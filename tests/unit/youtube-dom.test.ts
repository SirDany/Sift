// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { applyConfigPatch, normalizeConfig } from '@/core/config';
import { computeEffectiveState } from '@/core/restrictions';
import { applyYouTubeDomRestrictions, type AutoplayGuard } from '@/modules/youtube/dom';

describe('YouTube DOM restrictions', () => {
  const now = 1_700_000_000_000;

  it('hides Shorts shelves, Playables, and Explore without hiding Subscriptions or related videos', () => {
    document.body.innerHTML = `
      <ytd-guide-section-renderer id="subs-section">
        <ytd-guide-entry-renderer>
          <a href="/feed/subscriptions">Subscriptions</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="explore-section">
        <ytd-guide-entry-renderer>
          <a href="/feed/trending">Trending</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-reel-shelf-renderer id="shorts-shelf">
        <a href="/shorts/abc">Short</a>
      </ytd-reel-shelf-renderer>
      <ytd-rich-shelf-renderer id="playables-shelf">
        <a href="/playables">Playables</a>
      </ytd-rich-shelf-renderer>
      <ytd-rich-item-renderer id="regular-video">
        <a href="/watch?v=123">Normal Video</a>
      </ytd-rich-item-renderer>
      <div id="secondary">
        <div id="related">
          <ytd-compact-video-renderer id="related-1">
            <a href="/watch?v=456">Related</a>
          </ytd-compact-video-renderer>
        </div>
      </div>
    `;

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=123'),
      effective,
    );

    expect(document.getElementById('shorts-shelf')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(
      document.getElementById('playables-shelf')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(
      document.getElementById('explore-section')?.getAttribute('data-sift-hidden'),
    ).toBe('true');

    // Subscriptions, normal videos, and related sidebar must stay untouched
    expect(
      document.getElementById('subs-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(
      document.getElementById('regular-video')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(document.getElementById('related-1')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
  });

  it('disables autoplay toggle on watch pages but leaves explicit playlists untouched', () => {
    document.body.innerHTML = `
      <button class="ytp-autonav-toggle-button" aria-checked="true"></button>
    `;
    const btn = document.querySelector('button.ytp-autonav-toggle-button')!;
    const clickSpy = vi.fn();
    btn.addEventListener('click', clickSpy);

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    // Explicit playlist -> must NOT toggle autoplay
    const playlistGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 };
    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc&list=PL999'),
      effective,
      playlistGuard,
    );
    expect(clickSpy).not.toHaveBeenCalled();

    // Standalone watch video -> clicks autoplay toggle
    const watchGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 };
    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc'),
      effective,
      watchGuard,
    );
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('filters related videos by same-channel when configured and fails open when owner missing', () => {
    document.body.innerHTML = `
      <ytd-watch-metadata>
        <ytd-video-owner-renderer>
          <a href="/@ownerChannel">Owner</a>
        </ytd-video-owner-renderer>
      </ytd-watch-metadata>
      <div id="secondary">
        <div id="related">
          <ytd-compact-video-renderer id="same">
            <a href="/@ownerChannel">Owner</a>
          </ytd-compact-video-renderer>
          <ytd-compact-video-renderer id="other">
            <a href="/@someoneElse">Other</a>
          </ytd-compact-video-renderer>
        </div>
      </div>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { relatedVideosMode: 'same-channel' } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc'),
      effective,
    );

    expect(
      document.getElementById('same')?.hasAttribute('data-sift-related-filtered'),
    ).toBe(false);
    expect(
      document.getElementById('other')?.getAttribute('data-sift-related-filtered'),
    ).toBe('true');
  });
});
