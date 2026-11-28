// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  type MascotPose,
  mountMascot,
  renderMascotMarkup,
} from '@/ui/mascot';

const ALL_POSES: MascotPose[] = [
  'munching',
  'snuffling',
  'waiting',
  'hungry',
  'feasting',
  'curious',
];

const DISALLOWED_PATTERNS = [
  /https?:\/\//i,
  /youtube/i,
  /tiktok/i,
  /instagram/i,
  /reddit/i,
  /google/i,
];

describe('mascot component rendering', () => {
  it('renders all six poses using the official mascot asset without external URLs or brand logos', () => {
    for (const pose of ALL_POSES) {
      const markup = renderMascotMarkup(pose, { size: 120, label: `Sift ${pose}` });
      expect(markup).toContain(`data-sift-mascot="${pose}"`);
      expect(markup).toContain('src="/icon/mascot.png"');
      expect(markup).toContain('role="img"');
      expect(markup).toContain(`aria-label="Sift ${pose}"`);

      const withoutXmlns = markup.replace('http://www.w3.org/2000/svg', '');
      for (const pattern of DISALLOWED_PATTERNS) {
        expect(withoutXmlns).not.toMatch(pattern);
      }
    }
  });

  it('mounts mascot idempotently and swaps only when pose or size changes', () => {
    const host = document.createElement('div');
    mountMascot(host, 'munching', { size: 88, label: 'Munching' });
    const firstEl = host.firstElementChild;
    expect(firstEl?.getAttribute('data-sift-mascot')).toBe('munching');

    // Re-mounting same key should keep the exact same DOM node
    mountMascot(host, 'munching', { size: 88, label: 'Munching' });
    expect(host.firstElementChild).toBe(firstEl);

    // Changing pose should replace the element
    mountMascot(host, 'hungry', { size: 88, label: 'Hungry' });
    expect(host.firstElementChild).not.toBe(firstEl);
    expect(host.firstElementChild?.getAttribute('data-sift-mascot')).toBe('hungry');
  });
});
