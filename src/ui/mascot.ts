export type MascotPose =
  | 'munching'
  | 'snuffling'
  | 'waiting'
  | 'hungry'
  | 'feasting'
  | 'curious';

export interface MascotRenderOptions {
  size?: number;
  label?: string;
  className?: string;
}

const INK = '#141713';
const LIME = '#a4d571';
const CREAM = '#f7f6ee';
const CORAL = '#eb867a';
const GOLD = '#e5b242';

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderMoodOverlaySvg(pose: MascotPose): string {
  switch (pose) {
    case 'munching':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <circle cx="14" cy="40" r="3" fill="${GOLD}" stroke="${INK}" stroke-width="2" />
          <rect x="6" y="79" width="5" height="5" rx="1.5" fill="${CORAL}" stroke="${INK}" stroke-width="1.8" transform="rotate(-18 8 81)" />
          <path d="M112,26 L118,20 M116,38 L123,36" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" opacity="0.8" />
        </svg>
      `;

    case 'snuffling':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <!-- Sniff squiggles drifting from the snout -->
          <path d="M10,33 C15,28 20,33 24,28 M6,44 C11,40 16,44 20,40" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />
          <g transform="translate(4, 6) rotate(-10)">
            <rect x="0" y="0" width="20" height="14" rx="3" fill="${CREAM}" stroke="${INK}" stroke-width="2.3" />
            <path d="M4,5 L14,5 M4,9 L11,9" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" />
          </g>
        </svg>
      `;

    case 'waiting':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <!-- Countdown hourglass badge -->
          <g transform="translate(100, 88)">
            <rect x="-4" y="-4" width="26" height="32" rx="8" fill="${CREAM}" stroke="${INK}" stroke-width="2.2" />
            <path d="M3,2 L15,2 L10.5,12 L15,22 L3,22 L7.5,12 Z" fill="${LIME}" stroke="${INK}" stroke-width="2" stroke-linejoin="round" />
            <path d="M5,20 L13,20 L9,15 Z" fill="${GOLD}" />
          </g>
          <path d="M104,16 C108,12 112,17 116,13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity="0.8" />
        </svg>
      `;

    case 'hungry':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <!-- Tummy rumble lines + hovering untouched snack tile -->
          <path d="M12,92 C9,97 13,102 10,107 M114,82 C117,87 113,92 116,97" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity="0.85" />
          <g transform="translate(4, 8) rotate(-8)">
            <rect x="0" y="0" width="22" height="15" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2.3" />
            <circle cx="20" cy="2" r="4" fill="${CORAL}" stroke="${INK}" stroke-width="1.8" />
            <path d="M4,6 L14,6 M4,10 L11,10" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" />
          </g>
        </svg>
      `;

    case 'feasting':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <!-- Extra abstract clutter tiles & crumb confetti -->
          <g transform="translate(4, 16) rotate(-14)">
            <rect x="0" y="0" width="22" height="15" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2.3" />
            <path d="M4,6 L15,6 M4,10 L11,10" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" />
          </g>
          <circle cx="114" cy="26" r="4.5" fill="${CORAL}" stroke="${INK}" stroke-width="2" />
          <rect x="108" y="42" width="6" height="6" rx="1.5" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" transform="rotate(20 111 45)" />
          <path d="M10,88 L4,92 M116,60 L123,58" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />
        </svg>
      `;

    case 'curious':
      return `
        <svg class="sift-mascot-overlay" viewBox="0 0 128 128" fill="none" aria-hidden="true">
          <!-- Cheerful welcome sparks -->
          <path d="M14,22 L20,16 M10,32 L17,30 M110,20 L117,15 M114,32 L121,31" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />
          <circle cx="114" cy="46" r="3.5" fill="${LIME}" stroke="${INK}" stroke-width="2" />
        </svg>
      `;
  }
}

export function renderMascotMarkup(
  pose: MascotPose,
  options: MascotRenderOptions = {},
): string {
  const size = options.size ?? 120;
  const extraClass = options.className ? ` ${escapeAttr(options.className)}` : '';
  const ariaAttrs = options.label
    ? ` role="img" aria-label="${escapeAttr(options.label)}"`
    : ' aria-hidden="true"';

  return `<div class="sift-mascot sift-mascot--${pose}${extraClass}" data-sift-mascot="${pose}" style="width:${size}px;height:${size}px"${ariaAttrs}>
    <img class="sift-mascot-img" src="/icon/mascot.png" width="${size}" height="${size}" alt="" draggable="false" />
    ${renderMoodOverlaySvg(pose)}
  </div>`;
}

export function mountMascot(
  container: HTMLElement | null,
  pose: MascotPose,
  options: MascotRenderOptions = {},
): void {
  if (!container) {
    return;
  }
  const key = `${pose}:${options.size ?? 120}:${options.label ?? ''}`;
  if (container.dataset.mountedMascotKey === key) {
    return;
  }
  container.dataset.mountedMascotKey = key;
  container.innerHTML = renderMascotMarkup(pose, options);
}
