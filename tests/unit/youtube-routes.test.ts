import { describe, expect, it } from 'vitest';
import { normalizeConfig } from '@/core/config';
import { computeEffectiveState, YOUTUBE_RESTRICTION_KEYS } from '@/core/restrictions';
import { classifyYouTubeUrl, evaluateYouTubeNavigation } from '@/modules/youtube/routes';
import { evaluateUrl } from '@/navigation/matcher';

describe('YouTube URL classification and navigation decisions', () => {
  const now = 1_700_000_000_000;
  const baseEffective = computeEffectiveState(
    normalizeConfig({
      sites: { youtube: { blockedDiscoveryPaths: ['/gaming', '/podcasts'] } },
    }),
    { pendingChallenge: null, activeUnlocks: [] },
    now,
  );

  it('redirects desktop and mobile YouTube homepage to subscriptions', () => {
    const desktop = evaluateUrl('https://www.youtube.com/', baseEffective);
    expect(desktop).toEqual({
      action: 'redirect',
      targetUrl: 'https://www.youtube.com/feed/subscriptions',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
    });

    const bare = evaluateUrl('https://youtube.com/?app=desktop', baseEffective);
    expect(bare).toEqual({
      action: 'redirect',
      targetUrl: 'https://youtube.com/feed/subscriptions',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
    });

    const mobile = evaluateUrl('https://m.youtube.com/', baseEffective);
    expect(mobile).toEqual({
      action: 'redirect',
      targetUrl: 'https://m.youtube.com/feed/subscriptions',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
    });
  });

  it('preserves subscriptions, search, watch, channels, and playlists', () => {
    const allowedUrls = [
      'https://www.youtube.com/feed/subscriptions',
      'https://www.youtube.com/results?search_query=typescript+wxt',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL12345',
      'https://www.youtube.com/playlist?list=PL12345',
      'https://www.youtube.com/@veritasium',
      'https://www.youtube.com/channel/UC123456',
      'https://music.youtube.com/',
      'https://studio.youtube.com/',
    ];

    for (const url of allowedUrls) {
      expect(evaluateUrl(url, baseEffective)).toEqual({ action: 'allow' });
    }
  });

  it('blocks Shorts, Playables, Trending/Explore, and configured custom discovery paths', () => {
    expect(evaluateUrl('https://www.youtube.com/shorts/abc123', baseEffective)).toEqual({
      action: 'block',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.blockShorts,
      reason: 'shorts',
    });
    expect(evaluateUrl('https://m.youtube.com/shorts', baseEffective).action).toBe('block');
    expect(evaluateUrl('https://www.youtube.com/playables', baseEffective).action).toBe(
      'block',
    );
    expect(
      evaluateUrl('https://www.youtube.com/gaming/playables/123', baseEffective).action,
    ).toBe('block');
    expect(evaluateUrl('https://www.youtube.com/feed/trending', baseEffective).action).toBe(
      'block',
    );
    expect(evaluateUrl('https://www.youtube.com/feed/explore', baseEffective).action).toBe(
      'block',
    );
    expect(evaluateUrl('https://www.youtube.com/gaming', baseEffective).action).toBe(
      'block',
    );
    expect(
      evaluateUrl('https://www.youtube.com/podcasts/episodes', baseEffective).action,
    ).toBe('block');
  });

  it('allows blocked destinations during temporary unlock', () => {
    const unlockedShorts = computeEffectiveState(
      normalizeConfig(undefined),
      {
        pendingChallenge: null,
        activeUnlocks: [
          {
            id: 'u1',
            restrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockShorts],
            startedAt: now,
            expiresAt: now + 60_000,
          },
        ],
      },
      now + 5_000,
    );

    expect(
      evaluateYouTubeNavigation(
        new URL('https://www.youtube.com/shorts/xyz'),
        unlockedShorts,
      ),
    ).toEqual({ action: 'allow' });
    expect(
      evaluateYouTubeNavigation(
        new URL('https://www.youtube.com/playables'),
        unlockedShorts,
      ).action,
    ).toBe('block');
    expect(classifyYouTubeUrl(new URL('https://www.youtube.com/@handle'))).toBe('channel');
  });
});
