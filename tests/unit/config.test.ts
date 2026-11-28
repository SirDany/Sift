import { describe, expect, it } from 'vitest';
import {
  applyConfigPatch,
  doesConfigChangeRequireFriction,
  normalizeConfig,
  sanitizeDiscoveryPath,
} from '@/core/config';
import {
  DEFAULT_CONFIG,
  MAX_COUNTDOWN_SECONDS,
  MAX_UNLOCK_MINUTES,
  MIN_COUNTDOWN_SECONDS,
  MIN_UNLOCK_MINUTES,
} from '@/core/defaults';

describe('configuration management', () => {
  it('returns default configuration with all core restrictions enabled', () => {
    const cfg = normalizeConfig(undefined);
    expect(cfg).toEqual(DEFAULT_CONFIG);
    expect(cfg.schemaVersion).toBe(2);
    expect(cfg.masterEnabled).toBe(true);
    expect(cfg.sites.youtube.redirectHomepage).toBe(true);
    expect(cfg.sites.youtube.blockShorts).toBe(true);
    expect(cfg.sites.youtube.blockPlayables).toBe(true);
    expect(cfg.sites.youtube.blockExplore).toBe(true);
    expect(cfg.sites.youtube.disableAutoplay).toBe(true);
    expect(cfg.sites.youtube.subscriptionsTitleFirst).toBe(true);
    expect(cfg.sites.youtube.subscriptionsListView).toBe(false);
    expect(cfg.sites.youtube.dimWatchedVideos).toBe(true);
    expect(cfg.sites.youtube.hideSubscriptionViewCounts).toBe(true);
    expect(cfg.sites.youtube.hideCollabVideos).toBe(true);
    expect(cfg.sites.youtube.hideWatchEngagement).toBe(true);
    expect(cfg.sites.youtube.hideChannelStats).toBe(true);
    expect(cfg.sites.youtube.cleanSearchResults).toBe(true);
    expect(cfg.sites.youtube.relatedVideosMode).toBe('all');
    expect(cfg.unlock.countdownSeconds).toBe(60);
    expect(cfg.unlock.temporaryUnlockMinutes).toBe(15);
    expect(cfg.unlock.requireConfirmation).toBe(true);
  });

  it('migrates schemaVersion 1 configs to schemaVersion 2 with v0.3.0 defaults while preserving list view', () => {
    const migrated = normalizeConfig({
      schemaVersion: 1,
      masterEnabled: true,
      sites: {
        youtube: {
          subscriptionsTitleFirst: false,
          subscriptionsListView: false,
          dimWatchedVideos: false,
          hideSubscriptionViewCounts: false,
          hideCollabVideos: false,
          hideWatchEngagement: false,
          hideComments: true,
        },
      },
    });

    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.sites.youtube.subscriptionsListView).toBe(false);
    expect(migrated.sites.youtube.subscriptionsTitleFirst).toBe(true);
    expect(migrated.sites.youtube.dimWatchedVideos).toBe(true);
    expect(migrated.sites.youtube.hideSubscriptionViewCounts).toBe(true);
    expect(migrated.sites.youtube.hideCollabVideos).toBe(true);
    expect(migrated.sites.youtube.hideWatchEngagement).toBe(true);
    expect(migrated.sites.youtube.hideChannelStats).toBe(true);
    expect(migrated.sites.youtube.cleanSearchResults).toBe(true);
    expect(migrated.sites.youtube.hideComments).toBe(true);
  });

  it('clamps out-of-range unlock settings and handles malformed data safely', () => {
    const cfg = normalizeConfig({
      masterEnabled: 'yes',
      unlock: {
        countdownSeconds: 1,
        temporaryUnlockMinutes: 9999,
        requireConfirmation: 'nope',
      },
      sites: {
        youtube: {
          relatedVideosMode: 'invalid-mode',
          blockedDiscoveryPaths: ['/gaming/', 'https://www.youtube.com/podcasts?x=1'],
        },
      },
    });

    expect(cfg.masterEnabled).toBe(true);
    expect(cfg.unlock.countdownSeconds).toBe(MIN_COUNTDOWN_SECONDS);
    expect(cfg.unlock.temporaryUnlockMinutes).toBe(MAX_UNLOCK_MINUTES);
    expect(cfg.unlock.requireConfirmation).toBe(true);
    expect(cfg.sites.youtube.relatedVideosMode).toBe('all');
    expect(cfg.sites.youtube.blockedDiscoveryPaths).toEqual(['/gaming', '/podcasts']);

    const upperClamped = normalizeConfig({
      unlock: {
        countdownSeconds: 99999,
        temporaryUnlockMinutes: -5,
      },
    });
    expect(upperClamped.unlock.countdownSeconds).toBe(MAX_COUNTDOWN_SECONDS);
    expect(upperClamped.unlock.temporaryUnlockMinutes).toBe(MIN_UNLOCK_MINUTES);
  });

  it('rejects protected YouTube paths in blockedDiscoveryPaths', () => {
    expect(sanitizeDiscoveryPath('/feed/subscriptions')).toBeNull();
    expect(sanitizeDiscoveryPath('/watch')).toBeNull();
    expect(sanitizeDiscoveryPath('/results')).toBeNull();
    expect(sanitizeDiscoveryPath('/playlist')).toBeNull();
    expect(sanitizeDiscoveryPath('/channel/UC123')).toBeNull();
    expect(sanitizeDiscoveryPath('/@veritasium')).toBeNull();
    expect(sanitizeDiscoveryPath('/')).toBeNull();
    expect(sanitizeDiscoveryPath('gaming')).toBe('/gaming');
  });

  it('requires no friction when tightening restrictions, and requires friction when relaxing', () => {
    const base = normalizeConfig(undefined);

    // Tightening: enabling comments hiding or same-channel recommendations -> no friction
    const stricter = applyConfigPatch(base, {
      sites: {
        youtube: {
          hideComments: true,
          relatedVideosMode: 'same-channel',
          blockedDiscoveryPaths: ['/gaming'],
        },
      },
    });
    expect(doesConfigChangeRequireFriction(base, stricter).required).toBe(false);

    // Relaxing: disabling Shorts blocking -> friction required
    const disableShorts = applyConfigPatch(base, {
      sites: { youtube: { blockShorts: false } },
    });
    const shortsCheck = doesConfigChangeRequireFriction(base, disableShorts);
    expect(shortsCheck.required).toBe(true);
    expect(shortsCheck.purpose).toBe('modify-config');

    // Relaxing: disabling master protection -> friction required
    const disableMaster = applyConfigPatch(base, { masterEnabled: false });
    expect(doesConfigChangeRequireFriction(base, disableMaster).required).toBe(true);

    // Relaxing relatedVideosMode from same-channel back to all -> friction required
    const relaxRelated = applyConfigPatch(stricter, {
      sites: { youtube: { relatedVideosMode: 'all' } },
    });
    expect(doesConfigChangeRequireFriction(stricter, relaxRelated).required).toBe(true);

    // Removing a blocked discovery path -> friction required
    const removePath = applyConfigPatch(stricter, {
      sites: { youtube: { blockedDiscoveryPaths: [] } },
    });
    expect(doesConfigChangeRequireFriction(stricter, removePath).required).toBe(true);
  });

  it('requires deliberate confirmation for any change to unlock settings', () => {
    const base = normalizeConfig(undefined);
    const longerCountdown = applyConfigPatch(base, {
      unlock: { countdownSeconds: 120 },
    });
    const check = doesConfigChangeRequireFriction(base, longerCountdown);
    expect(check.required).toBe(true);
    expect(check.purpose).toBe('modify-unlock-settings');
  });

  it('allows toggling Subscriptions layout preferences freely while gating metric/filter disables', () => {
    const base = normalizeConfig(undefined);
    const enabledAll = applyConfigPatch(base, {
      sites: {
        youtube: {
          subscriptionsListView: true,
        },
      },
    });
    expect(doesConfigChangeRequireFriction(base, enabledAll).required).toBe(false);

    // Layout toggles switch back off without friction
    const layoutOff = applyConfigPatch(enabledAll, {
      sites: {
        youtube: {
          subscriptionsListView: false,
          subscriptionsTitleFirst: false,
        },
      },
    });
    expect(doesConfigChangeRequireFriction(enabledAll, layoutOff).required).toBe(false);

    // Disabling metric/filter restrictions requires friction
    for (const key of [
      'dimWatchedVideos',
      'hideSubscriptionViewCounts',
      'hideCollabVideos',
      'hideWatchEngagement',
      'hideChannelStats',
      'cleanSearchResults',
    ] as const) {
      const relaxed = applyConfigPatch(enabledAll, {
        sites: { youtube: { [key]: false } },
      });
      expect(doesConfigChangeRequireFriction(enabledAll, relaxed).required).toBe(true);
    }
  });
});
