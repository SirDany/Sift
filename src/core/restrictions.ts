import type {
  ActiveTemporaryUnlock,
  EffectiveState,
  RestrictionId,
  SiftConfig,
  UnlockState,
} from './types';

export const YOUTUBE_RESTRICTION_KEYS = {
  redirectHomepage: 'youtube.redirectHomepage',
  hideHomeFeed: 'youtube.hideHomeFeed',
  blockShorts: 'youtube.blockShorts',
  hideShortsUi: 'youtube.hideShortsUi',
  blockPlayables: 'youtube.blockPlayables',
  hidePlayablesUi: 'youtube.hidePlayablesUi',
  blockExplore: 'youtube.blockExplore',
  hideExploreUi: 'youtube.hideExploreUi',
  hideRecommendationMixes: 'youtube.hideRecommendationMixes',
  disableAutoplay: 'youtube.disableAutoplay',
  hideEndScreens: 'youtube.hideEndScreens',
  hideComments: 'youtube.hideComments',
  hideLiveChat: 'youtube.hideLiveChat',
  dimWatchedVideos: 'youtube.dimWatchedVideos',
  hideSubscriptionViewCounts: 'youtube.hideSubscriptionViewCounts',
  hideCollabVideos: 'youtube.hideCollabVideos',
  hideWatchEngagement: 'youtube.hideWatchEngagement',
  hideChannelStats: 'youtube.hideChannelStats',
  cleanSearchResults: 'youtube.cleanSearchResults',
} as const;

export const RESTRICTION_LABELS: Record<string, string> = {
  '*': 'All active restrictions',
  [YOUTUBE_RESTRICTION_KEYS.redirectHomepage]: 'Homepage redirect to Subscriptions',
  [YOUTUBE_RESTRICTION_KEYS.hideHomeFeed]: 'Hide homepage recommendation feed',
  [YOUTUBE_RESTRICTION_KEYS.blockShorts]: 'Block Shorts URLs',
  [YOUTUBE_RESTRICTION_KEYS.hideShortsUi]: 'Hide Shorts shelves and navigation',
  [YOUTUBE_RESTRICTION_KEYS.blockPlayables]: 'Block Playables URLs',
  [YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi]: 'Hide Playables sections',
  [YOUTUBE_RESTRICTION_KEYS.blockExplore]: 'Block Trending / Explore URLs',
  [YOUTUBE_RESTRICTION_KEYS.hideExploreUi]: 'Hide Trending / Explore navigation',
  [YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes]: 'Hide recommendation mixes',
  [YOUTUBE_RESTRICTION_KEYS.disableAutoplay]: 'Disable autoplay',
  [YOUTUBE_RESTRICTION_KEYS.hideEndScreens]: 'Hide end-screen recommendations',
  [YOUTUBE_RESTRICTION_KEYS.hideComments]: 'Hide video comments',
  [YOUTUBE_RESTRICTION_KEYS.hideLiveChat]: 'Hide live chat',
  [YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos]: 'Grey out watched videos (>=60%)',
  [YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts]: 'Hide view counts across YouTube',
  [YOUTUBE_RESTRICTION_KEYS.hideCollabVideos]: 'Hide collaboration videos in Subscriptions',
  [YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement]: 'Hide video views and like/dislike',
  [YOUTUBE_RESTRICTION_KEYS.hideChannelStats]: 'Hide channel subscriber and stat counts',
  [YOUTUBE_RESTRICTION_KEYS.cleanSearchResults]: 'Clean search results overview',
};

export function getActiveUnlocks(
  unlockState: UnlockState,
  now: number,
): ActiveTemporaryUnlock[] {
  return unlockState.activeUnlocks.filter(
    (entry) => entry.startedAt <= now && entry.expiresAt > now,
  );
}

export function isRestrictionTemporarilyUnlocked(
  unlockState: UnlockState,
  restrictionId: RestrictionId,
  now: number,
): boolean {
  const active = getActiveUnlocks(unlockState, now);
  return active.some(
    (entry) =>
      entry.restrictionIds.includes('*') || entry.restrictionIds.includes(restrictionId),
  );
}

export function computeEffectiveState(
  config: SiftConfig,
  unlockState: UnlockState,
  now: number,
): EffectiveState {
  const activeUnlocks = getActiveUnlocks(unlockState, now);
  const allPaused = activeUnlocks.some((entry) => entry.restrictionIds.includes('*'));
  const masterActive = config.masterEnabled && !allPaused;
  const yt = config.sites.youtube;
  const ytActive = masterActive && yt.enabled;

  const resolveBool = (restrictionId: RestrictionId, configuredValue: boolean): boolean => {
    if (!ytActive || !configuredValue) {
      return false;
    }
    return !isRestrictionTemporarilyUnlocked(unlockState, restrictionId, now);
  };

  const restrictions: Record<RestrictionId, boolean> = {
    [YOUTUBE_RESTRICTION_KEYS.redirectHomepage]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
      yt.redirectHomepage,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideHomeFeed]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideHomeFeed,
      yt.hideHomeFeed,
    ),
    [YOUTUBE_RESTRICTION_KEYS.blockShorts]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.blockShorts,
      yt.blockShorts,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideShortsUi]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideShortsUi,
      yt.hideShortsUi,
    ),
    [YOUTUBE_RESTRICTION_KEYS.blockPlayables]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.blockPlayables,
      yt.blockPlayables,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi,
      yt.hidePlayablesUi,
    ),
    [YOUTUBE_RESTRICTION_KEYS.blockExplore]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.blockExplore,
      yt.blockExplore,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideExploreUi]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideExploreUi,
      yt.hideExploreUi,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes,
      yt.hideRecommendationMixes,
    ),
    [YOUTUBE_RESTRICTION_KEYS.disableAutoplay]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.disableAutoplay,
      yt.disableAutoplay,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideEndScreens]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideEndScreens,
      yt.hideEndScreens,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideComments]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideComments,
      yt.hideComments,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideLiveChat]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideLiveChat,
      yt.hideLiveChat,
    ),
    [YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos,
      yt.dimWatchedVideos,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts,
      yt.hideSubscriptionViewCounts,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideCollabVideos]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideCollabVideos,
      yt.hideCollabVideos,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement,
      yt.hideWatchEngagement,
    ),
    [YOUTUBE_RESTRICTION_KEYS.hideChannelStats]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.hideChannelStats,
      yt.hideChannelStats,
    ),
    [YOUTUBE_RESTRICTION_KEYS.cleanSearchResults]: resolveBool(
      YOUTUBE_RESTRICTION_KEYS.cleanSearchResults,
      yt.cleanSearchResults,
    ),
  };

  const relatedUnlocked = isRestrictionTemporarilyUnlocked(
    unlockState,
    'youtube.relatedVideosMode',
    now,
  );

  return {
    masterActive,
    restrictions,
    activeUnlocks,
    sites: config.sites,
    relatedVideosMode: !ytActive || relatedUnlocked ? 'all' : yt.relatedVideosMode,
    blockedDiscoveryPaths: ytActive ? yt.blockedDiscoveryPaths : [],
  };
}

export function countActiveRestrictions(
  config: SiftConfig,
  effective: EffectiveState,
): { active: number; configured: number; temporarilyUnlocked: number } {
  const yt = config.sites.youtube;
  const configuredEntries: Array<[RestrictionId, boolean]> = [
    [YOUTUBE_RESTRICTION_KEYS.redirectHomepage, yt.redirectHomepage],
    [YOUTUBE_RESTRICTION_KEYS.hideHomeFeed, yt.hideHomeFeed],
    [YOUTUBE_RESTRICTION_KEYS.blockShorts, yt.blockShorts],
    [YOUTUBE_RESTRICTION_KEYS.hideShortsUi, yt.hideShortsUi],
    [YOUTUBE_RESTRICTION_KEYS.blockPlayables, yt.blockPlayables],
    [YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi, yt.hidePlayablesUi],
    [YOUTUBE_RESTRICTION_KEYS.blockExplore, yt.blockExplore],
    [YOUTUBE_RESTRICTION_KEYS.hideExploreUi, yt.hideExploreUi],
    [YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes, yt.hideRecommendationMixes],
    [YOUTUBE_RESTRICTION_KEYS.disableAutoplay, yt.disableAutoplay],
    [YOUTUBE_RESTRICTION_KEYS.hideEndScreens, yt.hideEndScreens],
    [YOUTUBE_RESTRICTION_KEYS.hideComments, yt.hideComments],
    [YOUTUBE_RESTRICTION_KEYS.hideLiveChat, yt.hideLiveChat],
    [YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos, yt.dimWatchedVideos],
    [YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts, yt.hideSubscriptionViewCounts],
    [YOUTUBE_RESTRICTION_KEYS.hideCollabVideos, yt.hideCollabVideos],
    [YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement, yt.hideWatchEngagement],
    [YOUTUBE_RESTRICTION_KEYS.hideChannelStats, yt.hideChannelStats],
    [YOUTUBE_RESTRICTION_KEYS.cleanSearchResults, yt.cleanSearchResults],
  ];

  let configured = 0;
  let active = 0;
  let temporarilyUnlocked = 0;

  for (const [id, isEnabled] of configuredEntries) {
    if (!isEnabled) {
      continue;
    }
    configured += 1;
    if (effective.restrictions[id]) {
      active += 1;
    } else if (config.masterEnabled && yt.enabled) {
      temporarilyUnlocked += 1;
    }
  }

  return { active, configured, temporarilyUnlocked };
}
