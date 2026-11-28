import { describe, expect, it } from 'vitest';
import { applyConfigPatch, normalizeConfig } from '@/core/config';
import { createDefaultPersistedState } from '@/core/defaults';
import {
  computeEffectiveState,
  countActiveRestrictions,
  YOUTUBE_RESTRICTION_KEYS,
} from '@/core/restrictions';

describe('restriction state transitions', () => {
  const now = 1_700_000_000_000;

  it('enforces all default YouTube restrictions when active', () => {
    const persisted = createDefaultPersistedState();
    const effective = computeEffectiveState(
      persisted.config,
      persisted.unlockState,
      now,
    );

    expect(effective.masterActive).toBe(true);
    expect(effective.restrictions[YOUTUBE_RESTRICTION_KEYS.redirectHomepage]).toBe(true);
    expect(effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]).toBe(true);
    expect(effective.restrictions[YOUTUBE_RESTRICTION_KEYS.hideComments]).toBe(false);

    const counts = countActiveRestrictions(persisted.config, effective);
    expect(counts.configured).toBe(10);
    expect(counts.active).toBe(10);
    expect(counts.temporarilyUnlocked).toBe(0);
  });

  it('temporarily disables only the targeted restriction until expiration', () => {
    const config = normalizeConfig(undefined);
    const unlockState = {
      pendingChallenge: null,
      activeUnlocks: [
        {
          id: 'u1',
          restrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockShorts],
          startedAt: now,
          expiresAt: now + 15 * 60_000,
        },
      ],
    };

    const duringUnlock = computeEffectiveState(config, unlockState, now + 60_000);
    expect(duringUnlock.masterActive).toBe(true);
    expect(duringUnlock.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]).toBe(false);
    expect(duringUnlock.restrictions[YOUTUBE_RESTRICTION_KEYS.blockPlayables]).toBe(true);

    const atExactExpiry = computeEffectiveState(
      config,
      unlockState,
      now + 15 * 60_000,
    );
    expect(atExactExpiry.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]).toBe(true);
  });

  it('pauses all restrictions for wildcard temporary unlock or disabled master/site', () => {
    const config = normalizeConfig(undefined);
    const wildcardState = {
      pendingChallenge: null,
      activeUnlocks: [
        {
          id: 'u_all',
          restrictionIds: ['*'],
          startedAt: now,
          expiresAt: now + 60_000,
        },
      ],
    };

    const effective = computeEffectiveState(config, wildcardState, now + 10_000);
    expect(effective.masterActive).toBe(false);
    expect(effective.restrictions[YOUTUBE_RESTRICTION_KEYS.redirectHomepage]).toBe(false);
    expect(effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]).toBe(false);

    const siteDisabled = applyConfigPatch(config, {
      sites: { youtube: { enabled: false } },
    });
    const effectiveSiteDisabled = computeEffectiveState(
      siteDisabled,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );
    expect(effectiveSiteDisabled.masterActive).toBe(true);
    expect(
      effectiveSiteDisabled.restrictions[YOUTUBE_RESTRICTION_KEYS.redirectHomepage],
    ).toBe(false);
  });
});
