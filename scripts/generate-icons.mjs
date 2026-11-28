import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const rootDir = path.resolve(import.meta.dirname, '..');
const sourcePath = path.join(rootDir, 'assets', 'mascot-source.jpg');
const iconDir = path.join(rootDir, 'public', 'icon');

if (!fs.existsSync(sourcePath)) {
  throw new Error(`Missing mascot source image at ${sourcePath}`);
}

const sourceBase64 = fs.readFileSync(sourcePath).toString('base64');
const sourceDataUrl = `data:image/jpeg;base64,${sourceBase64}`;

fs.mkdirSync(iconDir, { recursive: true });
const staleSvg = path.join(iconDir, 'icon.svg');
if (fs.existsSync(staleSvg)) {
  fs.unlinkSync(staleSvg);
}

const browser = await chromium.launch({ channel: 'chromium', headless: true });

try {
  const page = await browser.newPage();

  const outputs = await page.evaluate(async (dataUrl) => {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    srcCtx.drawImage(img, 0, 0);

    const imageData = srcCtx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const total = w * h;
    const removed = new Uint8Array(total);
    const visited = new Uint8Array(total);

    const isExteriorBg = (idx) => {
      const i = idx * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      const lum = (r + g + b) / 3;
      // Removes pure white backdrop and the soft grey ground shadow while stopping cleanly at the black outline.
      return chroma <= 24 && lum >= 195;
    };

    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const pushIfSeed = (x, y) => {
      const idx = y * w + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      if (isExteriorBg(idx)) {
        removed[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfSeed(x, 0);
      pushIfSeed(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      pushIfSeed(0, y);
      pushIfSeed(w - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < w - 1 ? idx + 1 : -1,
        y > 0 ? idx - w : -1,
        y < h - 1 ? idx + w : -1,
      ];

      for (const nIdx of neighbors) {
        if (nIdx < 0 || visited[nIdx]) continue;
        visited[nIdx] = 1;
        if (isExteriorBg(nIdx)) {
          removed[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }

    // Clear exterior pixels
    for (let idx = 0; idx < total; idx++) {
      if (removed[idx]) {
        const i = idx * 4;
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      }
    }

    // 2-pass anti-alias de-fringe on dark outline outer boundary to eliminate white JPEG halos on dark surfaces
    let frontier = removed;
    for (let pass = 0; pass < 2; pass++) {
      const nextFrontier = new Uint8Array(total);
      for (let idx = 0; idx < total; idx++) {
        if (removed[idx]) continue;
        const x = idx % w;
        const y = (idx - x) / w;
        let touchesRemoved = false;
        if (x > 0 && frontier[idx - 1]) touchesRemoved = true;
        else if (x < w - 1 && frontier[idx + 1]) touchesRemoved = true;
        else if (y > 0 && frontier[idx - w]) touchesRemoved = true;
        else if (y < h - 1 && frontier[idx + w]) touchesRemoved = true;

        if (!touchesRemoved) continue;
        const i = idx * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const chroma = max - min;
        const lum = (r + g + b) / 3;

        if (chroma <= 26 && lum > 110) {
          // Neutral grey/white JPEG halo pixel adjacent to exterior background
          const factor = Math.max(0, Math.min(1, (195 - lum) / 85));
          data[i] = Math.round(r * 0.2);
          data[i + 1] = Math.round(g * 0.2);
          data[i + 2] = Math.round(b * 0.2);
          data[i + 3] = Math.round(data[i + 3] * factor);
          if (data[i + 3] < 24) {
            data[i + 3] = 0;
            nextFrontier[idx] = 1;
          }
        }
      }
      frontier = nextFrontier;
    }

    srcCtx.putImageData(imageData, 0, 0);

    // Compute tight bounding box of non-transparent pixels
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const alpha = data[(y * w + x) * 4 + 3];
        if (alpha > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;
    const cropSize = Math.max(cropW, cropH);

    // Render cleanly into square target PNGs using progressive step-down for sharp small icons
    const renderSquare = (targetSize, padRatio) => {
      const out = document.createElement('canvas');
      out.width = targetSize;
      out.height = targetSize;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const pad = targetSize * padRatio;
      const avail = targetSize - pad * 2;
      const scale = avail / cropSize;
      const drawW = cropW * scale;
      const drawH = cropH * scale;
      const dx = (targetSize - drawW) / 2;
      const dy = (targetSize - drawH) / 2;

      ctx.drawImage(srcCanvas, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
      return out.toDataURL('image/png');
    };

    return {
      mascot: renderSquare(384, 0.03),
      128: renderSquare(128, 0.03),
      48: renderSquare(48, 0.02),
      32: renderSquare(32, 0.01),
      16: renderSquare(16, 0.0),
    };
  }, sourceDataUrl);

  const writeDataUrl = (filename, dataUrl) => {
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(path.join(iconDir, filename), Buffer.from(base64, 'base64'));
  };

  writeDataUrl('mascot.png', outputs.mascot);
  writeDataUrl('128.png', outputs['128']);
  writeDataUrl('48.png', outputs['48']);
  writeDataUrl('32.png', outputs['32']);
  writeDataUrl('16.png', outputs['16']);
} finally {
  await browser.close();
}

console.log('Generated transparent mascot and toolbar icons in public/icon/');
