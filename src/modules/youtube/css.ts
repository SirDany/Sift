import type { EffectiveState } from '../../core/types';
import { YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
import { classifyYouTubeUrl } from './routes';
import { YOUTUBE_SELECTORS } from './selectors';

const STYLE_ELEMENT_ID = 'sift-youtube-styles';

export const ROOT_ATTRS = {
  hideShorts: 'data-sift-yt-hide-shorts',
  hidePlayables: 'data-sift-yt-hide-playables',
  hideHome: 'data-sift-yt-hide-home',
  hideExplore: 'data-sift-yt-hide-explore',
  hideEndScreens: 'data-sift-yt-hide-endscreens',
  hideComments: 'data-sift-yt-hide-comments',
  hideLiveChat: 'data-sift-yt-hide-livechat',
  hideMixes: 'data-sift-yt-hide-mixes',
  relatedMode: 'data-sift-yt-related-mode',
  subsTitleFirst: 'data-sift-yt-subs-title-first',
  subsList: 'data-sift-yt-subs-list',
  dimWatched: 'data-sift-yt-dim-watched',
  hideSubsViews: 'data-sift-yt-hide-subs-views',
  hideCollabs: 'data-sift-yt-hide-collabs',
  hideWatchEngagement: 'data-sift-yt-hide-watch-engagement',
  hideChannelStats: 'data-sift-yt-hide-channel-stats',
  cleanSearchResults: 'data-sift-yt-clean-search',
  pageKind: 'data-sift-yt-page',
} as const;

export function buildYouTubeStylesheet(): string {
  const shortsSelectors = [
    ...YOUTUBE_SELECTORS.shortsShelfDirect,
    'ytd-guide-entry-renderer:has(a[href="/shorts"])',
    'ytd-mini-guide-entry-renderer:has(a[href="/shorts"])',
    'ytd-guide-entry-renderer:has(a[title="Shorts"])',
    'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
    'yt-tab-shape[tab-title="Shorts"]',
  ].join(',\n');

  const homeSelectors = [
    ...YOUTUBE_SELECTORS.homeFeed,
    'ytd-guide-entry-renderer:has(a[href="/"])',
    'ytd-mini-guide-entry-renderer:has(a[href="/"])',
  ].join(',\n');
  const exploreSectionSelectors = [
    'ytd-guide-section-renderer:has(a[href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"])',
    'ytd-guide-section-renderer:has(a[href="/feed/trending"])',
    'ytd-guide-section-renderer:has(a[href^="/feed/storefront"])',
    'ytd-guide-section-renderer:has(a[href*="youtubekids.com"])',
    'ytd-guide-section-renderer:has(a[href*="music.youtube.com"])',
    'ytd-guide-section-renderer:has(a[href="/premium"])',
  ].join(',\n');
  const endScreenSelectors = YOUTUBE_SELECTORS.endScreens.join(',\n');
  const commentSelectors = YOUTUBE_SELECTORS.comments.join(',\n');
  const liveChatSelectors = YOUTUBE_SELECTORS.liveChat.join(',\n');
  const mixSelectors = YOUTUBE_SELECTORS.mixDirect.join(',\n');
  const relatedSelectors = YOUTUBE_SELECTORS.relatedSidebar.join(',\n');
  const watchEngagementSelectors = [
    ...YOUTUBE_SELECTORS.watchLikeDislike,
    ...YOUTUBE_SELECTORS.watchViewCountDirect,
  ].join(',\n');
  const channelStatSelectors = YOUTUBE_SELECTORS.channelStatDirect.join(',\n');
  const searchDescriptionSelectors = YOUTUBE_SELECTORS.searchDescriptions.join(',\n');

  return `
/* Sift YouTube intentional-consumption rules */
[data-sift-hidden="true"],
[data-sift-related-filtered="true"] {
  display: none !important;
}

[data-sift-watched-dimmed="true"] {
  opacity: 0.42 !important;
  filter: grayscale(85%) !important;
  transition: opacity 0.15s ease, filter 0.15s ease;
}

[data-sift-watched-dimmed="true"]:hover {
  opacity: 0.78 !important;
  filter: grayscale(25%) !important;
}

html[${ROOT_ATTRS.hideShorts}="true"] :is(${shortsSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideHome}="true"] :is(${homeSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideExplore}="true"] :is(${exploreSectionSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideEndScreens}="true"] :is(${endScreenSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideComments}="true"] :is(${commentSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideLiveChat}="true"] :is(${liveChatSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideMixes}="true"] :is(${mixSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.relatedMode}="hidden"] :is(${relatedSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideWatchEngagement}="true"] :is(${watchEngagementSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideChannelStats}="true"] :is(${channelStatSelectors}):not(ytd-about-channel-renderer *):not(tp-yt-paper-dialog *):not(ytd-engagement-panel-section-list-renderer *) {
  display: none !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(${searchDescriptionSelectors}) {
  display: none !important;
}

html[${ROOT_ATTRS.hideSubsViews}="true"] [data-sift-reason="subs-views"] + span::before,
html[${ROOT_ATTRS.hideWatchEngagement}="true"] [data-sift-reason="watch-engagement"] + span::before,
html[${ROOT_ATTRS.hideChannelStats}="true"] [data-sift-reason="channel-stats"] + span::before {
  content: none !important;
  display: none !important;
  margin: 0 !important;
}

/* Direct zero-latency hiding for 2026 YouTube ViewModel view counters across all pages (e.g. ▷ 68K) */
html[${ROOT_ATTRS.hideSubsViews}="true"] :is(
  .ytContentMetadataViewModelLeadingIcon,
  .ytContentMetadataViewModelLeadingIcon + .ytContentMetadataViewModelMetadataText,
  .ytContentMetadataViewModelLeadingIcon + .ytContentMetadataViewModelMetadataText + .ytContentMetadataViewModelDelimiter,
  .yt-content-metadata-view-model-wiz__leading-icon,
  .yt-content-metadata-view-model-wiz__leading-icon + .yt-content-metadata-view-model-wiz__metadata-text,
  .yt-content-metadata-view-model-wiz__leading-icon + .yt-content-metadata-view-model-wiz__metadata-text + .yt-content-metadata-view-model-wiz__delimiter,
  .ytContentMetadataViewModelMetadataText[aria-label*="view" i],
  .ytContentMetadataViewModelMetadataText[aria-label*="view" i] + .ytContentMetadataViewModelDelimiter,
  .ytContentMetadataViewModelMetadataText[aria-label*="aufruf" i],
  .ytContentMetadataViewModelMetadataText[aria-label*="aufruf" i] + .ytContentMetadataViewModelDelimiter,
  .ytContentMetadataViewModelMetadataText[aria-label*="vue" i],
  .ytContentMetadataViewModelMetadataText[aria-label*="vue" i] + .ytContentMetadataViewModelDelimiter,
  .ytContentMetadataViewModelMetadataText[aria-label*="vista" i],
  .ytContentMetadataViewModelMetadataText[aria-label*="vista" i] + .ytContentMetadataViewModelDelimiter
):not(ytd-about-channel-renderer *):not(tp-yt-paper-dialog *):not(ytd-engagement-panel-section-list-renderer *) {
  display: none !important;
}

/* Subscriptions & Channel List View */
:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="channels"]
) ytd-rich-grid-renderer {
  --ytd-rich-grid-items-per-row: 1 !important;
  --ytd-rich-grid-item-max-width: 960px !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="channels"]
) :is(ytd-rich-grid-row, ytd-rich-grid-row #contents) {
  display: flex !important;
  flex-direction: column !important;
  gap: 10px !important;
  width: 100% !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="channels"]
) ytd-rich-item-renderer {
  width: 100% !important;
  max-width: 960px !important;
  margin: 0 0 10px 0 !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="channels"]
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: row !important;
  align-items: flex-start !important;
  gap: 16px !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse[page-subtype="channels"]
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  flex: 0 0 210px !important;
  width: 210px !important;
  max-width: 210px !important;
}

/* Search Results Unified Grid / List Overview */
html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search ytd-item-section-renderer > #contents {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)) !important;
  gap: 16px !important;
  align-items: start !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search ytd-item-section-renderer > #contents > :is(
  ytd-channel-renderer,
  ytd-playlist-renderer,
  ytd-shelf-renderer,
  yt-did-you-mean-renderer,
  ytd-showing-results-for-renderer,
  ytd-background-promo-renderer,
  ytd-clarification-renderer,
  ytd-reel-shelf-renderer
) {
  grid-column: 1 / -1 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search :is(ytd-video-renderer, yt-lockup-view-model) {
  width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search :is(ytd-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search :is(ytd-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  width: 100% !important;
  max-width: 100% !important;
  flex: 0 0 auto !important;
  margin-right: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] ytd-search ytd-item-section-renderer > #contents {
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] ytd-search :is(ytd-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: row !important;
  align-items: flex-start !important;
  gap: 16px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] ytd-search :is(ytd-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  flex: 0 0 210px !important;
  width: 210px !important;
  max-width: 210px !important;
}

/* Title-First Emphasis across Subscriptions, Channel, and Clean Search */
:is(
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, yt-lockup-view-model) :is(#video-title, a.yt-lockup-metadata-view-model-wiz__title, a.ytLockupMetadataViewModelTitle, h3 a) {
  font-size: 1.75rem !important;
  line-height: 1.3 !important;
  font-weight: 600 !important;
}

:is(
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  opacity: 0.86;
  filter: saturate(0.75);
  transition: opacity 0.15s ease, filter 0.15s ease;
}

:is(
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, yt-lockup-view-model):hover :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  opacity: 1;
  filter: none;
}

:is(
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, ytd-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: column-reverse !important;
  gap: 8px !important;
}

:is(
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) ytd-search
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  width: 82% !important;
  max-width: 82% !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, ytd-video-renderer #dismissible, yt-lockup-view-model > div) {
  flex-direction: row-reverse !important;
  justify-content: space-between !important;
}

:is(
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="subscriptions"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse[page-subtype="channels"],
  html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer, yt-lockup-view-model) :is(ytd-thumbnail, yt-thumbnail-view-model, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage) {
  flex: 0 0 150px !important;
  width: 150px !important;
  max-width: 150px !important;
}
`.trim();
}

export function ensureYouTubeStyles(doc: Document): void {
  const target = doc.head ?? doc.documentElement;
  if (!target) {
    return;
  }
  const existing = doc.getElementById(STYLE_ELEMENT_ID);
  if (existing) {
    if (target.lastElementChild !== existing) {
      target.appendChild(existing);
    }
    return;
  }
  const style = doc.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = buildYouTubeStylesheet();
  target.appendChild(style);
}

function setBoolAttr(el: Element, attr: string, enabled: boolean): void {
  if (enabled) {
    el.setAttribute(attr, 'true');
  } else {
    el.removeAttribute(attr);
  }
}

export function syncRootYouTubeAttributes(
  doc: Document,
  effective: EffectiveState,
  url?: URL,
): void {
  const root = doc.documentElement;
  if (!root) {
    return;
  }

  if (url) {
    const kind = classifyYouTubeUrl(url);
    if (
      kind === 'subscriptions' ||
      kind === 'watch' ||
      kind === 'search' ||
      kind === 'channel' ||
      kind === 'playlist'
    ) {
      root.setAttribute(ROOT_ATTRS.pageKind, kind);
    } else {
      root.removeAttribute(ROOT_ATTRS.pageKind);
    }
  }

  const ytActive = effective.masterActive && effective.sites.youtube.enabled;
  const r = effective.restrictions;

  setBoolAttr(
    root,
    ROOT_ATTRS.hideShorts,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideShortsUi]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hidePlayables,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideHome,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideHomeFeed]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideExplore,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideExploreUi]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideEndScreens,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideEndScreens]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideComments,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideComments]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideLiveChat,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideLiveChat]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideMixes,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.subsTitleFirst,
    ytActive && effective.sites.youtube.subscriptionsTitleFirst,
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.subsList,
    ytActive && effective.sites.youtube.subscriptionsListView,
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.dimWatched,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideSubsViews,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideCollabs,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideCollabVideos]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideWatchEngagement,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.hideChannelStats,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideChannelStats]),
  );
  setBoolAttr(
    root,
    ROOT_ATTRS.cleanSearchResults,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.cleanSearchResults]),
  );

  if (ytActive) {
    root.setAttribute(ROOT_ATTRS.relatedMode, effective.relatedVideosMode);
  } else {
    root.setAttribute(ROOT_ATTRS.relatedMode, 'all');
  }
}
