import { YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
import type { DnrRuleSpec, EffectiveState, NavigationDecision } from '../../core/types';

export type YouTubeRouteKind =
  | 'homepage'
  | 'subscriptions'
  | 'watch'
  | 'search'
  | 'channel'
  | 'playlist'
  | 'shorts'
  | 'playables'
  | 'explore'
  | 'custom-discovery'
  | 'other';

const YOUTUBE_WEB_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);

export const YOUTUBE_DNR_RULE_IDS = {
  redirectDesktopHomepage: 1001,
  redirectMobileHomepage: 1002,
  blockShorts: 1003,
  blockPlayables: 1004,
  blockExplore: 1005,
  customDiscoveryBase: 1100,
} as const;

export function isYouTubeWebHost(hostname: string): boolean {
  return YOUTUBE_WEB_HOSTS.has(hostname.toLowerCase());
}

function matchesPathPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isExplicitPlaylistUrl(url: URL): boolean {
  if (url.pathname.toLowerCase() === '/playlist') {
    return true;
  }
  const list = url.searchParams.get('list');
  return Boolean(list && !list.startsWith('RD'));
}

export function classifyYouTubeUrl(
  url: URL,
  customBlockedPaths: readonly string[] = [],
): YouTubeRouteKind {
  const path = url.pathname.toLowerCase();

  if (path === '' || path === '/') {
    return 'homepage';
  }

  if (matchesPathPrefix(path, '/feed/subscriptions')) {
    return 'subscriptions';
  }

  if (path === '/watch') {
    return 'watch';
  }

  if (path === '/results') {
    return 'search';
  }

  if (path === '/playlist') {
    return 'playlist';
  }

  if (
    path.startsWith('/@') ||
    matchesPathPrefix(path, '/channel') ||
    matchesPathPrefix(path, '/c') ||
    matchesPathPrefix(path, '/user')
  ) {
    return 'channel';
  }

  if (matchesPathPrefix(path, '/shorts')) {
    return 'shorts';
  }

  if (
    matchesPathPrefix(path, '/playables') ||
    matchesPathPrefix(path, '/gaming/playables')
  ) {
    return 'playables';
  }

  if (
    matchesPathPrefix(path, '/feed/trending') ||
    matchesPathPrefix(path, '/feed/explore') ||
    matchesPathPrefix(path, '/trending') ||
    matchesPathPrefix(path, '/explore')
  ) {
    return 'explore';
  }

  for (const customPath of customBlockedPaths) {
    const normalized = customPath.toLowerCase();
    if (normalized && matchesPathPrefix(path, normalized)) {
      return 'custom-discovery';
    }
  }

  return 'other';
}

export function evaluateYouTubeNavigation(
  url: URL,
  effective: EffectiveState,
): NavigationDecision {
  if (!isYouTubeWebHost(url.hostname)) {
    return { action: 'allow' };
  }

  if (!effective.masterActive || !effective.sites.youtube.enabled) {
    return { action: 'allow' };
  }

  const kind = classifyYouTubeUrl(url, effective.blockedDiscoveryPaths);

  if (kind === 'homepage' && effective.restrictions[YOUTUBE_RESTRICTION_KEYS.redirectHomepage]) {
    return {
      action: 'redirect',
      targetUrl: `${url.protocol}//${url.host}/feed/subscriptions`,
      restrictionId: YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
    };
  }

  if (kind === 'shorts' && effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]) {
    return {
      action: 'block',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.blockShorts,
      reason: 'shorts',
    };
  }

  if (kind === 'playables' && effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockPlayables]) {
    return {
      action: 'block',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.blockPlayables,
      reason: 'playables',
    };
  }

  if (kind === 'explore' && effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockExplore]) {
    return {
      action: 'block',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.blockExplore,
      reason: 'explore',
    };
  }

  if (
    kind === 'custom-discovery' &&
    effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockExplore]
  ) {
    return {
      action: 'block',
      restrictionId: YOUTUBE_RESTRICTION_KEYS.blockExplore,
      reason: 'discovery',
    };
  }

  return { action: 'allow' };
}

function escapeRegexLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildYouTubeDnrRules(effective: EffectiveState): DnrRuleSpec[] {
  if (!effective.masterActive || !effective.sites.youtube.enabled) {
    return [];
  }

  const rules: DnrRuleSpec[] = [];

  if (effective.restrictions[YOUTUBE_RESTRICTION_KEYS.redirectHomepage]) {
    rules.push(
      {
        id: YOUTUBE_DNR_RULE_IDS.redirectDesktopHomepage,
        priority: 10,
        regexFilter: '^https?://(www\\.)?youtube\\.com/?(\\?.*)?$',
        redirectUrl: 'https://www.youtube.com/feed/subscriptions',
      },
      {
        id: YOUTUBE_DNR_RULE_IDS.redirectMobileHomepage,
        priority: 10,
        regexFilter: '^https?://m\\.youtube\\.com/?(\\?.*)?$',
        redirectUrl: 'https://m.youtube.com/feed/subscriptions',
      },
    );
  }

  if (effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockShorts]) {
    rules.push({
      id: YOUTUBE_DNR_RULE_IDS.blockShorts,
      priority: 20,
      regexFilter: '^https?://(www\\.|m\\.)?youtube\\.com/shorts(/.*|\\?.*)?$',
      extensionPath:
        '/blocked.html?module=youtube&restriction=youtube.blockShorts&reason=shorts',
    });
  }

  if (effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockPlayables]) {
    rules.push({
      id: YOUTUBE_DNR_RULE_IDS.blockPlayables,
      priority: 20,
      regexFilter:
        '^https?://(www\\.|m\\.)?youtube\\.com/(gaming/)?playables(/.*|\\?.*)?$',
      extensionPath:
        '/blocked.html?module=youtube&restriction=youtube.blockPlayables&reason=playables',
    });
  }

  if (effective.restrictions[YOUTUBE_RESTRICTION_KEYS.blockExplore]) {
    rules.push({
      id: YOUTUBE_DNR_RULE_IDS.blockExplore,
      priority: 20,
      regexFilter:
        '^https?://(www\\.|m\\.)?youtube\\.com/(feed/)?(trending|explore)(/.*|\\?.*)?$',
      extensionPath:
        '/blocked.html?module=youtube&restriction=youtube.blockExplore&reason=explore',
    });

    effective.blockedDiscoveryPaths.slice(0, 20).forEach((path, index) => {
      const escaped = escapeRegexLiteral(path);
      rules.push({
        id: YOUTUBE_DNR_RULE_IDS.customDiscoveryBase + index,
        priority: 15,
        regexFilter: `^https?://(www\\.|m\\.)?youtube\\.com${escaped}(/.*|\\?.*)?$`,
        extensionPath:
          '/blocked.html?module=youtube&restriction=youtube.blockExplore&reason=discovery',
      });
    });
  }

  return rules;
}
