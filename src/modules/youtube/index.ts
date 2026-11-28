import { YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
import type {
  EffectiveState,
  NavigationDecision,
  RestrictionGroupDefinition,
  SiteModuleId,
} from '../../core/types';
import { buildYouTubeDnrRules, evaluateYouTubeNavigation } from './routes';

export interface SiteModule {
  id: SiteModuleId;
  name: string;
  description: string;
  hostPatterns: string[];
  matchesHost: (hostname: string) => boolean;
  groups: RestrictionGroupDefinition[];
  evaluateNavigation: (url: URL, effective: EffectiveState) => NavigationDecision;
  buildDnrRules: typeof buildYouTubeDnrRules;
}

export const YOUTUBE_GROUPS: RestrictionGroupDefinition[] = [
  {
    id: 'homepage',
    title: 'Homepage',
    description: 'Replace the algorithmic homepage feed with your intentional subscriptions.',
    settings: [
      {
        key: 'redirectHomepage',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.redirectHomepage,
        label: 'Redirect homepage to Subscriptions',
        description: 'Redirects youtube.com/ directly to /feed/subscriptions.',
        kind: 'boolean',
      },
      {
        key: 'hideHomeFeed',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideHomeFeed,
        label: 'Hide homepage feed and Home button',
        description:
          'Hides the home recommendation grid and removes the left-sidebar Home navigation button.',
        kind: 'boolean',
      },
    ],
  },
  {
    id: 'subscriptions',
    title: 'Subscriptions',
    description: 'Primary entry point into YouTube.',
    preservedNote:
      'Preserved by Sift: native upload ordering, subscription filters, and channel list remain untouched.',
    settings: [
      {
        key: 'subscriptionsPreserved',
        label: 'Native Subscriptions Feed',
        description: 'Always allowed and never reordered or filtered.',
        kind: 'info',
      },
      {
        key: 'subscriptionsTitleFirst',
        label: 'Emphasize titles over thumbnails',
        description:
          'Makes video titles larger and places them ahead of a softened, smaller thumbnail across Subscriptions, Search, and Channel pages.',
        kind: 'boolean',
        optional: true,
      },
      {
        key: 'subscriptionsListView',
        label: 'Show video feeds as a list',
        description:
          'Switches Subscriptions, Search, and Channel overviews into a single-column list instead of a grid.',
        kind: 'boolean',
        optional: true,
      },
      {
        key: 'dimWatchedVideos',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos,
        label: 'Grey out videos watched 60% or more',
        description:
          'Dims videos watched at least 60% across Subscriptions, Search, and Channel overviews.',
        kind: 'boolean',
        optional: true,
      },
      {
        key: 'hideSubscriptionViewCounts',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts,
        label: 'Hide video view counts across YouTube',
        description:
          'Removes view counts from video cards across Subscriptions, Search, Channel pages, and Watch recommendations while keeping upload dates.',
        kind: 'boolean',
        optional: true,
      },
      {
        key: 'hideCollabVideos',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideCollabVideos,
        label: 'Hide collaboration videos from other channels',
        description:
          'Hides multi-channel collaboration uploads shown inside Subscriptions.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
  {
    id: 'shorts',
    title: 'Shorts',
    description: 'Remove short-form vertical video feeds and direct Shorts playback.',
    settings: [
      {
        key: 'blockShorts',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.blockShorts,
        label: 'Block Shorts URLs',
        description: 'Blocks direct navigation and SPA transitions to /shorts/*.',
        kind: 'boolean',
      },
      {
        key: 'hideShortsUi',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideShortsUi,
        label: 'Hide Shorts shelves and navigation',
        description: 'Hides Shorts shelves, cards, and sidebar/tab navigation links.',
        kind: 'boolean',
      },
    ],
  },
  {
    id: 'playables',
    title: 'Playables',
    description: 'Remove YouTube Playables mini-games.',
    settings: [
      {
        key: 'blockPlayables',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.blockPlayables,
        label: 'Block Playables URLs',
        description: 'Blocks /playables and /gaming/playables routes.',
        kind: 'boolean',
      },
      {
        key: 'hidePlayablesUi',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi,
        label: 'Hide Playables sections',
        description: 'Hides Playables shelves and navigation links.',
        kind: 'boolean',
      },
    ],
  },
  {
    id: 'explore',
    title: 'Trending / Explore',
    description: 'Block discovery hubs and optional custom discovery paths.',
    settings: [
      {
        key: 'blockExplore',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.blockExplore,
        label: 'Block Trending & Explore URLs',
        description: 'Blocks /feed/trending, /feed/explore, and custom discovery paths.',
        kind: 'boolean',
      },
      {
        key: 'hideExploreUi',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideExploreUi,
        label: 'Hide Explore & More from YouTube navigation',
        description:
          'Hides Explore, Trending, and More from YouTube sections from the YouTube sidebar.',
        kind: 'boolean',
      },
      {
        key: 'blockedDiscoveryPaths',
        label: 'Additional blocked discovery paths',
        description: 'Optional YouTube paths (e.g. /gaming, /podcasts) blocked alongside Explore.',
        kind: 'path-list',
      },
    ],
  },
  {
    id: 'search',
    title: 'Search',
    description: 'Intentional topic lookup.',
    preservedNote:
      'Preserved by Sift: search queries, search results, and search filters remain fully functional.',
    settings: [
      {
        key: 'searchPreserved',
        label: 'YouTube Search',
        description: 'Always allowed so you can look up specific videos intentionally.',
        kind: 'info',
      },
      {
        key: 'cleanSearchResults',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.cleanSearchResults,
        label: 'Clean search results overview',
        description:
          'Displays search results in the same clean Grid or List overview as Subscriptions without video descriptions or view counts.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
  {
    id: 'recommendations',
    title: 'Video Recommendations',
    description: 'Distinguish contextual watch-page recommendations from algorithmic mixes.',
    settings: [
      {
        key: 'relatedVideosMode',
        label: 'Related videos sidebar behavior',
        description:
          'Keep contextual related videos visible by default, limit to same channel, or hide.',
        kind: 'select',
        options: [
          { value: 'all', label: 'Show all related videos (Recommended)' },
          { value: 'same-channel', label: 'Show videos from the same channel only' },
          { value: 'hidden', label: 'Hide related videos sidebar' },
        ],
      },
      {
        key: 'hideRecommendationMixes',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes,
        label: 'Hide recommendation mixes',
        description: 'Hides auto-generated Mix / Radio playlists.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
  {
    id: 'autoplay',
    title: 'Autoplay',
    description: 'Prevent YouTube from automatically starting another video after playback ends.',
    settings: [
      {
        key: 'disableAutoplay',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.disableAutoplay,
        label: 'Disable autoplay',
        description:
          'Switches off the player Autoplay toggle on watch pages without disrupting explicit playlists.',
        kind: 'boolean',
      },
    ],
  },
  {
    id: 'endScreens',
    title: 'End Screens',
    description: 'Remove video overlays that suggest other videos at the end of playback.',
    settings: [
      {
        key: 'hideEndScreens',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideEndScreens,
        label: 'Hide end-screen recommendations',
        description: 'Hides end-screen cards and up-next overlays inside the video player.',
        kind: 'boolean',
      },
    ],
  },
  {
    id: 'watchMetrics',
    title: 'Metrics & Channel Popularity',
    description:
      'Hide engagement numbers and channel popularity stats so videos are evaluated without social proof.',
    settings: [
      {
        key: 'hideWatchEngagement',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement,
        label: 'Hide video view count and like/dislike buttons',
        description:
          'Removes view counts and thumbs up/down buttons on watch pages while keeping upload date, Share, and Save.',
        kind: 'boolean',
        optional: true,
      },
      {
        key: 'hideChannelStats',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideChannelStats,
        label: 'Hide channel subscriber and stat counts',
        description:
          'Hides subscriber counts under channel names, search channel cards, and channel overview headers while keeping the About/Details panel intact.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
  {
    id: 'comments',
    title: 'Comments',
    description: 'Optional distraction control for video comment threads.',
    settings: [
      {
        key: 'hideComments',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideComments,
        label: 'Hide video comments',
        description: 'Hides the comments section below videos.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
  {
    id: 'liveChat',
    title: 'Live Chat',
    description: 'Optional distraction control for livestream chat panels.',
    settings: [
      {
        key: 'hideLiveChat',
        restrictionId: YOUTUBE_RESTRICTION_KEYS.hideLiveChat,
        label: 'Hide live chat',
        description: 'Hides live chat alongside livestreams and premieres.',
        kind: 'boolean',
        optional: true,
      },
    ],
  },
];

export const youtubeModule: SiteModule = {
  id: 'youtube',
  name: 'YouTube',
  description:
    'Transform YouTube into an intentional viewing environment while preserving Subscriptions, Search, and contextual recommendations.',
  hostPatterns: ['*://youtube.com/*', '*://www.youtube.com/*', '*://m.youtube.com/*'],
  matchesHost: (hostname) => {
    const h = hostname.toLowerCase();
    return h === 'youtube.com' || h === 'www.youtube.com' || h === 'm.youtube.com';
  },
  groups: YOUTUBE_GROUPS,
  evaluateNavigation: evaluateYouTubeNavigation,
  buildDnrRules: buildYouTubeDnrRules,
};
