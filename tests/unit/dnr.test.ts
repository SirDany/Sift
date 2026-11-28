import { describe, expect, it } from 'vitest';
import { normalizeConfig } from '@/core/config';
import { computeEffectiveState, YOUTUBE_RESTRICTION_KEYS } from '@/core/restrictions';
import { compileDnrRules } from '@/navigation/dnr';

describe('declarativeNetRequest rule compilation', () => {
  const now = 1_700_000_000_000;

  it('compiles regex rules that accurately match targets and spare allowed routes', () => {
    const config = normalizeConfig({
      sites: { youtube: { blockedDiscoveryPaths: ['/gaming'] } },
    });
    const effective = computeEffectiveState(
      config,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );
    const rules = compileDnrRules(effective);

    expect(rules.length).toBe(6);

    const matchesAnyRule = (url: string): boolean =>
      rules.some((rule) => new RegExp(rule.condition.regexFilter ?? '').test(url));

    expect(matchesAnyRule('https://www.youtube.com/')).toBe(true);
    expect(matchesAnyRule('https://youtube.com/?hl=en')).toBe(true);
    expect(matchesAnyRule('https://m.youtube.com/')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/shorts/abc')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/playables')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/gaming/playables')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/feed/trending')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/feed/explore')).toBe(true);
    expect(matchesAnyRule('https://www.youtube.com/gaming')).toBe(true);

    // Allowed intentional routes must NOT match any DNR redirect/block rule
    expect(matchesAnyRule('https://www.youtube.com/feed/subscriptions')).toBe(false);
    expect(matchesAnyRule('https://www.youtube.com/watch?v=12345')).toBe(false);
    expect(matchesAnyRule('https://www.youtube.com/results?search_query=rust')).toBe(false);
    expect(matchesAnyRule('https://www.youtube.com/@3blue1brown')).toBe(false);
    expect(matchesAnyRule('https://www.youtube.com/playlist?list=PL123')).toBe(false);
    expect(matchesAnyRule('https://music.youtube.com/')).toBe(false);
  });

  it('removes specific DNR rules when unlocked or disabled', () => {
    const config = normalizeConfig(undefined);
    const effective = computeEffectiveState(
      config,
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
      now + 1000,
    );
    const rules = compileDnrRules(effective);
    const hasShortsRule = rules.some((r) =>
      r.action.redirect?.extensionPath?.includes('youtube.blockShorts'),
    );
    expect(hasShortsRule).toBe(false);
    expect(rules.length).toBe(4);
  });
});
