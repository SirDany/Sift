import type {
  SiftConfig,
  SiftPersistedState,
  UnlockSettings,
  UnlockState,
  YouTubeSiteConfig,
} from './types';

export const CONFIG_SCHEMA_VERSION = 2;

export const MIN_COUNTDOWN_SECONDS = 10;
export const MAX_COUNTDOWN_SECONDS = 600;
export const MIN_UNLOCK_MINUTES = 1;
export const MAX_UNLOCK_MINUTES = 120;
export const CHALLENGE_GRACE_MS = 5 * 60 * 1000;

export const DEFAULT_UNLOCK_SETTINGS: UnlockSettings = {
  countdownSeconds: 60,
  requireConfirmation: true,
  temporaryUnlockMinutes: 15,
};

export const DEFAULT_YOUTUBE_CONFIG: YouTubeSiteConfig = {
  enabled: true,
  redirectHomepage: true,
  hideHomeFeed: true,
  blockShorts: true,
  hideShortsUi: true,
  blockPlayables: true,
  hidePlayablesUi: true,
  blockExplore: true,
  hideExploreUi: true,
  blockedDiscoveryPaths: [],
  relatedVideosMode: 'all',
  hideRecommendationMixes: false,
  disableAutoplay: true,
  hideEndScreens: true,
  hideComments: false,
  hideLiveChat: false,
  subscriptionsTitleFirst: true,
  subscriptionsListView: false,
  dimWatchedVideos: true,
  hideSubscriptionViewCounts: true,
  hideCollabVideos: true,
  hideWatchEngagement: true,
  hideChannelStats: true,
  cleanSearchResults: true,
};

export const DEFAULT_CONFIG: SiftConfig = {
  schemaVersion: CONFIG_SCHEMA_VERSION,
  masterEnabled: true,
  unlock: { ...DEFAULT_UNLOCK_SETTINGS },
  sites: {
    youtube: {
      ...DEFAULT_YOUTUBE_CONFIG,
      blockedDiscoveryPaths: [...DEFAULT_YOUTUBE_CONFIG.blockedDiscoveryPaths],
    },
  },
};

export const DEFAULT_UNLOCK_STATE: UnlockState = {
  pendingChallenge: null,
  activeUnlocks: [],
};

export function createDefaultPersistedState(): SiftPersistedState {
  return {
    config: {
      schemaVersion: CONFIG_SCHEMA_VERSION,
      masterEnabled: DEFAULT_CONFIG.masterEnabled,
      unlock: { ...DEFAULT_UNLOCK_SETTINGS },
      sites: {
        youtube: {
          ...DEFAULT_YOUTUBE_CONFIG,
          blockedDiscoveryPaths: [...DEFAULT_YOUTUBE_CONFIG.blockedDiscoveryPaths],
        },
      },
    },
    unlockState: {
      pendingChallenge: null,
      activeUnlocks: [],
    },
  };
}
