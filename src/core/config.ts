import {
  CONFIG_SCHEMA_VERSION,
  DEFAULT_CONFIG,
  DEFAULT_UNLOCK_SETTINGS,
  DEFAULT_YOUTUBE_CONFIG,
  MAX_COUNTDOWN_SECONDS,
  MAX_UNLOCK_MINUTES,
  MIN_COUNTDOWN_SECONDS,
  MIN_UNLOCK_MINUTES,
} from './defaults';
import type {
  PartialConfigPatch,
  RelatedVideosMode,
  SiftConfig,
  UnlockSettings,
  YouTubeSiteConfig,
} from './types';

const PROTECTED_YOUTUBE_PATHS = [
  '/feed/subscriptions',
  '/watch',
  '/results',
  '/playlist',
  '/channel',
  '/@',
];

const RELATED_MODE_STRICTNESS: Record<RelatedVideosMode, number> = {
  all: 0,
  'same-channel': 1,
  hidden: 2,
};

const YOUTUBE_BOOLEAN_RESTRICTION_KEYS: Array<{
  key: keyof YouTubeSiteConfig;
  label: string;
}> = [
  { key: 'redirectHomepage', label: 'Redirect YouTube homepage' },
  { key: 'hideHomeFeed', label: 'Hide homepage recommendation feed' },
  { key: 'blockShorts', label: 'Block Shorts URLs' },
  { key: 'hideShortsUi', label: 'Hide Shorts UI and shelves' },
  { key: 'blockPlayables', label: 'Block Playables URLs' },
  { key: 'hidePlayablesUi', label: 'Hide Playables sections' },
  { key: 'blockExplore', label: 'Block Trending / Explore URLs' },
  { key: 'hideExploreUi', label: 'Hide Trending / Explore navigation' },
  { key: 'hideRecommendationMixes', label: 'Hide recommendation mixes' },
  { key: 'disableAutoplay', label: 'Disable autoplay' },
  { key: 'hideEndScreens', label: 'Hide end screens' },
  { key: 'hideComments', label: 'Hide comments' },
  { key: 'hideLiveChat', label: 'Hide live chat' },
  { key: 'dimWatchedVideos', label: 'Grey out watched videos (>=60%)' },
  { key: 'hideSubscriptionViewCounts', label: 'Hide view counts across YouTube' },
  { key: 'hideCollabVideos', label: 'Hide collaboration videos in Subscriptions' },
  { key: 'hideWatchEngagement', label: 'Hide views and like/dislike on videos' },
  { key: 'hideChannelStats', label: 'Hide channel subscriber and stat counts' },
  { key: 'cleanSearchResults', label: 'Clean search results overview' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  return Math.min(max, Math.max(min, rounded));
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizeRelatedMode(value: unknown, fallback: RelatedVideosMode): RelatedVideosMode {
  if (value === 'all' || value === 'same-channel' || value === 'hidden') {
    return value;
  }
  return fallback;
}

/**
 * Normalizes a custom YouTube discovery path (e.g. "gaming/" -> "/gaming")
 * and rejects empty, malformed, or protected intentional-consumption paths.
 */
export function sanitizeDiscoveryPath(rawPath: string): string | null {
  const trimmed = rawPath.trim().toLowerCase();
  if (!trimmed) {
    return null;
  }

  let candidate = trimmed;
  if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
    try {
      candidate = new URL(candidate).pathname.toLowerCase();
    } catch {
      return null;
    }
  }

  const withoutQuery = (candidate.split(/[?#]/)[0] ?? '').trim();
  if (!withoutQuery) {
    return null;
  }

  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const cleaned = withLeadingSlash.replace(/\/+/g, '/').replace(/\/+$/, '') || '/';

  if (cleaned === '/' || cleaned.length > 100) {
    return null;
  }

  if (!/^\/[a-z0-9/_-]+$/.test(cleaned)) {
    return null;
  }

  for (const protectedPath of PROTECTED_YOUTUBE_PATHS) {
    if (cleaned === protectedPath || cleaned.startsWith(`${protectedPath}/`)) {
      return null;
    }
    if (protectedPath === '/@' && cleaned.startsWith('/@')) {
      return null;
    }
  }

  return cleaned;
}

export function sanitizeDiscoveryPaths(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') {
      continue;
    }
    const sanitized = sanitizeDiscoveryPath(item);
    if (sanitized && !seen.has(sanitized)) {
      seen.add(sanitized);
      result.push(sanitized);
    }
    if (result.length >= 20) {
      break;
    }
  }
  return result;
}

export function normalizeUnlockSettings(raw: unknown): UnlockSettings {
  const src = isRecord(raw) ? raw : {};
  return {
    countdownSeconds: clampInteger(
      src.countdownSeconds,
      MIN_COUNTDOWN_SECONDS,
      MAX_COUNTDOWN_SECONDS,
      DEFAULT_UNLOCK_SETTINGS.countdownSeconds,
    ),
    requireConfirmation: normalizeBoolean(
      src.requireConfirmation,
      DEFAULT_UNLOCK_SETTINGS.requireConfirmation,
    ),
    temporaryUnlockMinutes: clampInteger(
      src.temporaryUnlockMinutes,
      MIN_UNLOCK_MINUTES,
      MAX_UNLOCK_MINUTES,
      DEFAULT_UNLOCK_SETTINGS.temporaryUnlockMinutes,
    ),
  };
}

export function normalizeYouTubeConfig(raw: unknown): YouTubeSiteConfig {
  const src = isRecord(raw) ? raw : {};
  return {
    enabled: normalizeBoolean(src.enabled, DEFAULT_YOUTUBE_CONFIG.enabled),
    redirectHomepage: normalizeBoolean(
      src.redirectHomepage,
      DEFAULT_YOUTUBE_CONFIG.redirectHomepage,
    ),
    hideHomeFeed: normalizeBoolean(src.hideHomeFeed, DEFAULT_YOUTUBE_CONFIG.hideHomeFeed),
    blockShorts: normalizeBoolean(src.blockShorts, DEFAULT_YOUTUBE_CONFIG.blockShorts),
    hideShortsUi: normalizeBoolean(src.hideShortsUi, DEFAULT_YOUTUBE_CONFIG.hideShortsUi),
    blockPlayables: normalizeBoolean(src.blockPlayables, DEFAULT_YOUTUBE_CONFIG.blockPlayables),
    hidePlayablesUi: normalizeBoolean(
      src.hidePlayablesUi,
      DEFAULT_YOUTUBE_CONFIG.hidePlayablesUi,
    ),
    blockExplore: normalizeBoolean(src.blockExplore, DEFAULT_YOUTUBE_CONFIG.blockExplore),
    hideExploreUi: normalizeBoolean(src.hideExploreUi, DEFAULT_YOUTUBE_CONFIG.hideExploreUi),
    blockedDiscoveryPaths: sanitizeDiscoveryPaths(src.blockedDiscoveryPaths),
    relatedVideosMode: normalizeRelatedMode(
      src.relatedVideosMode,
      DEFAULT_YOUTUBE_CONFIG.relatedVideosMode,
    ),
    hideRecommendationMixes: normalizeBoolean(
      src.hideRecommendationMixes,
      DEFAULT_YOUTUBE_CONFIG.hideRecommendationMixes,
    ),
    disableAutoplay: normalizeBoolean(
      src.disableAutoplay,
      DEFAULT_YOUTUBE_CONFIG.disableAutoplay,
    ),
    hideEndScreens: normalizeBoolean(src.hideEndScreens, DEFAULT_YOUTUBE_CONFIG.hideEndScreens),
    hideComments: normalizeBoolean(src.hideComments, DEFAULT_YOUTUBE_CONFIG.hideComments),
    hideLiveChat: normalizeBoolean(src.hideLiveChat, DEFAULT_YOUTUBE_CONFIG.hideLiveChat),
    subscriptionsTitleFirst: normalizeBoolean(
      src.subscriptionsTitleFirst,
      DEFAULT_YOUTUBE_CONFIG.subscriptionsTitleFirst,
    ),
    subscriptionsListView: normalizeBoolean(
      src.subscriptionsListView,
      DEFAULT_YOUTUBE_CONFIG.subscriptionsListView,
    ),
    dimWatchedVideos: normalizeBoolean(
      src.dimWatchedVideos,
      DEFAULT_YOUTUBE_CONFIG.dimWatchedVideos,
    ),
    hideSubscriptionViewCounts: normalizeBoolean(
      src.hideSubscriptionViewCounts,
      DEFAULT_YOUTUBE_CONFIG.hideSubscriptionViewCounts,
    ),
    hideCollabVideos: normalizeBoolean(
      src.hideCollabVideos,
      DEFAULT_YOUTUBE_CONFIG.hideCollabVideos,
    ),
    hideWatchEngagement: normalizeBoolean(
      src.hideWatchEngagement,
      DEFAULT_YOUTUBE_CONFIG.hideWatchEngagement,
    ),
    hideChannelStats: normalizeBoolean(
      src.hideChannelStats,
      DEFAULT_YOUTUBE_CONFIG.hideChannelStats,
    ),
    cleanSearchResults: normalizeBoolean(
      src.cleanSearchResults,
      DEFAULT_YOUTUBE_CONFIG.cleanSearchResults,
    ),
  };
}

export function normalizeConfig(raw: unknown): SiftConfig {
  const src = isRecord(raw) ? raw : {};
  const rawSites = isRecord(src.sites) ? src.sites : {};
  const isV1Migration = src.schemaVersion === 1;
  const rawYoutube = isRecord(rawSites.youtube) ? rawSites.youtube : {};
  const migratedYoutube = isV1Migration
    ? {
        ...rawYoutube,
        subscriptionsTitleFirst: true,
        dimWatchedVideos: true,
        hideSubscriptionViewCounts: true,
        hideCollabVideos: true,
        hideWatchEngagement: true,
        hideChannelStats: true,
        cleanSearchResults: true,
      }
    : rawYoutube;

  const extraSites: Record<string, Record<string, unknown>> = {};
  for (const [siteId, value] of Object.entries(rawSites)) {
    if (siteId !== 'youtube' && isRecord(value)) {
      extraSites[siteId] = { ...value };
    }
  }

  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    masterEnabled: normalizeBoolean(src.masterEnabled, DEFAULT_CONFIG.masterEnabled),
    unlock: normalizeUnlockSettings(src.unlock),
    sites: {
      ...extraSites,
      youtube: normalizeYouTubeConfig(migratedYoutube),
    },
  };
}

export function applyConfigPatch(current: SiftConfig, patch: PartialConfigPatch): SiftConfig {
  const nextSites: SiftConfig['sites'] = {
    ...current.sites,
    youtube: {
      ...current.sites.youtube,
      ...(patch.sites?.youtube ?? {}),
    },
  };

  if (patch.sites) {
    for (const [siteId, sitePatch] of Object.entries(patch.sites)) {
      if (siteId !== 'youtube' && sitePatch) {
        const existing = isRecord(current.sites[siteId]) ? current.sites[siteId] : {};
        nextSites[siteId] = { ...existing, ...sitePatch };
      }
    }
  }

  return normalizeConfig({
    schemaVersion: current.schemaVersion,
    masterEnabled: patch.masterEnabled ?? current.masterEnabled,
    unlock: {
      ...current.unlock,
      ...(patch.unlock ?? {}),
    },
    sites: nextSites,
  });
}

export interface FrictionCheckResult {
  required: boolean;
  purpose?: 'modify-config' | 'modify-unlock-settings';
  reasons: string[];
}

/**
 * Enforces asymmetric friction:
 * - Making restrictions stricter applies immediately without friction.
 * - Weakening or disabling active protections requires deliberate confirmation.
 * - Any change to unlock settings itself requires deliberate confirmation.
 */
export function doesConfigChangeRequireFriction(
  current: SiftConfig,
  next: SiftConfig,
): FrictionCheckResult {
  const unlockChanged =
    current.unlock.countdownSeconds !== next.unlock.countdownSeconds ||
    current.unlock.requireConfirmation !== next.unlock.requireConfirmation ||
    current.unlock.temporaryUnlockMinutes !== next.unlock.temporaryUnlockMinutes;

  if (unlockChanged) {
    return {
      required: true,
      purpose: 'modify-unlock-settings',
      reasons: ['Modify unlock mechanism settings'],
    };
  }

  const reasons: string[] = [];

  if (current.masterEnabled && !next.masterEnabled) {
    reasons.push('Disable Sift master protection');
  }

  const curYt = current.sites.youtube;
  const nextYt = next.sites.youtube;

  if (curYt.enabled && !nextYt.enabled) {
    reasons.push('Disable YouTube module');
  }

  for (const { key, label } of YOUTUBE_BOOLEAN_RESTRICTION_KEYS) {
    if (curYt[key] === true && nextYt[key] === false) {
      reasons.push(`Disable "${label}"`);
    }
  }

  if (
    RELATED_MODE_STRICTNESS[nextYt.relatedVideosMode] <
    RELATED_MODE_STRICTNESS[curYt.relatedVideosMode]
  ) {
    reasons.push(
      `Relax related videos mode from "${curYt.relatedVideosMode}" to "${nextYt.relatedVideosMode}"`,
    );
  }

  const nextPathSet = new Set(nextYt.blockedDiscoveryPaths);
  for (const oldPath of curYt.blockedDiscoveryPaths) {
    if (!nextPathSet.has(oldPath)) {
      reasons.push(`Remove blocked discovery path "${oldPath}"`);
    }
  }

  if (reasons.length > 0) {
    return {
      required: true,
      purpose: 'modify-config',
      reasons,
    };
  }

  return {
    required: false,
    reasons: [],
  };
}
