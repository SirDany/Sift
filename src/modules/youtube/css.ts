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

  const lockupMediaSlotInner =
    ':is(.yt-lockup-view-model__content-image, .yt-lockup-view-model-wiz__content-image, .ytLockupViewModelContentImage, yt-thumbnail-view-model, yt-collection-thumbnail-view-model, a:has(yt-thumbnail-view-model, yt-collection-thumbnail-view-model))';
  const lockupMediaSlot = `yt-lockup-view-model > div > ${lockupMediaSlotInner}`;
  const lockupMetadataSlot =
    'yt-lockup-view-model > div > :is(.yt-lockup-view-model__metadata, .yt-lockup-view-model-wiz__metadata, .ytLockupViewModelMetadata, yt-lockup-metadata-view-model)';
  const titleSelectors =
    ':is(#video-title, a.yt-lockup-metadata-view-model__title, a.yt-lockup-metadata-view-model-wiz__title, a.ytLockupMetadataViewModelTitle, h3 a)';

  const buildBrowseScopes = (extraHtmlAttrs = ''): string =>
    [
      `html${extraHtmlAttrs}[${ROOT_ATTRS.pageKind}="subscriptions"] ytd-browse:not([hidden])`,
      `html${extraHtmlAttrs} ytd-browse[page-subtype="subscriptions"]`,
      `html${extraHtmlAttrs}[${ROOT_ATTRS.pageKind}="channel"] ytd-browse:not([hidden])`,
      `html${extraHtmlAttrs} ytd-browse[page-subtype="channels"]`,
    ].join(',\n  ');

  const subsListBrowseScopes = buildBrowseScopes(`[${ROOT_ATTRS.subsList}="true"]`);
  const subsTitleFirstBrowseScopes = buildBrowseScopes(`[${ROOT_ATTRS.subsTitleFirst}="true"]`);
  const subsTitleFirstGridBrowseScopes = buildBrowseScopes(
    `[${ROOT_ATTRS.subsTitleFirst}="true"]:not([${ROOT_ATTRS.subsList}="true"])`,
  );
  const subsTitleFirstListBrowseScopes = buildBrowseScopes(
    `[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"]`,
  );

  const searchPrimaryContainers = [
    'ytd-search:not([hidden]) ytd-item-section-renderer > #contents',
    'ytd-search:not([hidden]) ytd-shelf-renderer ytd-vertical-list-renderer > #items',
  ];
  const searchCardTags =
    ':is(ytd-video-renderer, yt-lockup-view-model, ytd-playlist-renderer, ytd-radio-renderer)';
  const searchContainerList = searchPrimaryContainers.join(',\n');
  const searchDirectChildren = searchPrimaryContainers.map((c) => `${c} > *`).join(',\n');
  const searchNonCardChildren = searchPrimaryContainers
    .map(
      (c) =>
        `${c} > :not(ytd-video-renderer):not(yt-lockup-view-model):not(ytd-playlist-renderer):not(ytd-radio-renderer)`,
    )
    .join(',\n');
  const searchCardRoots = searchPrimaryContainers
    .map((c) => `${c} > ${searchCardTags}`)
    .join(',\n');
  const searchCardFlexContainers = searchPrimaryContainers
    .flatMap((c) => [
      `${c} > ytd-video-renderer > #dismissible`,
      `${c} > yt-lockup-view-model > div`,
      `${c} > ytd-playlist-renderer`,
      `${c} > ytd-radio-renderer`,
    ])
    .join(',\n');
  const searchCardMediaSlots = searchPrimaryContainers
    .flatMap((c) => [
      `${c} > ytd-video-renderer > #dismissible > ytd-thumbnail`,
      `${c} > ${lockupMediaSlot}`,
      `${c} > ytd-playlist-renderer > ytd-playlist-thumbnail`,
      `${c} > ytd-radio-renderer > ytd-playlist-thumbnail`,
    ])
    .join(',\n');
  const searchCardHoverMediaSlots = searchPrimaryContainers
    .flatMap((c) => [
      `${c} > ytd-video-renderer:hover > #dismissible > ytd-thumbnail`,
      `${c} > yt-lockup-view-model:hover > div > ${lockupMediaSlotInner}`,
      `${c} > ytd-playlist-renderer:hover > ytd-playlist-thumbnail`,
      `${c} > ytd-radio-renderer:hover > ytd-playlist-thumbnail`,
    ])
    .join(',\n');
  const searchCardMetadataSlots = searchPrimaryContainers
    .flatMap((c) => [
      `${c} > ytd-video-renderer > #dismissible > .text-wrapper`,
      `${c} > ${lockupMetadataSlot}`,
      `${c} > ytd-playlist-renderer > #content`,
      `${c} > ytd-radio-renderer > #content`,
    ])
    .join(',\n');
  const searchCardTitles = searchPrimaryContainers
    .map((c) => `${c} > ${searchCardTags} ${titleSelectors}`)
    .join(',\n');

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
html[${ROOT_ATTRS.hideChannelStats}="true"] [data-sift-reason="channel-stats"] + span::before,
html[${ROOT_ATTRS.hideSubsViews}="true"] span:has(+ [data-sift-reason="subs-views"])::after,
html[${ROOT_ATTRS.hideWatchEngagement}="true"] span:has(+ [data-sift-reason="watch-engagement"])::after,
html[${ROOT_ATTRS.hideChannelStats}="true"] span:has(+ [data-sift-reason="channel-stats"])::after {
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

/* Prevent double-shrinking nested thumbnails inside yt-lockup-view-model media slots */
:is(
  html[${ROOT_ATTRS.subsList}="true"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.subsTitleFirst}="true"] ytd-browse:not([hidden]),
  html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden])
) yt-lockup-view-model > div > :is(
  .yt-lockup-view-model__content-image,
  .yt-lockup-view-model-wiz__content-image,
  .ytLockupViewModelContentImage,
  a:has(yt-thumbnail-view-model, yt-collection-thumbnail-view-model)
) :is(yt-thumbnail-view-model, yt-collection-thumbnail-view-model) {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
}

/* Subscriptions & Channel List View */
:is(
  ${subsListBrowseScopes}
) ytd-rich-grid-renderer {
  --ytd-rich-grid-items-per-row: 1 !important;
  --ytd-rich-grid-item-max-width: 960px !important;
}

:is(
  ${subsListBrowseScopes}
) :is(ytd-rich-grid-row, ytd-rich-grid-row #contents) {
  display: flex !important;
  flex-direction: column !important;
  gap: 10px !important;
  width: 100% !important;
}

:is(
  ${subsListBrowseScopes}
) ytd-rich-item-renderer {
  width: 100% !important;
  max-width: 960px !important;
  margin: 0 0 10px 0 !important;
}

:is(
  ${subsListBrowseScopes}
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: row !important;
  align-items: flex-start !important;
  gap: 16px !important;
}

:is(
  ${subsListBrowseScopes}
) :is(ytd-rich-item-renderer ytd-thumbnail, ytd-grid-video-renderer ytd-thumbnail, ${lockupMediaSlot}) {
  flex: 0 0 210px !important;
  width: 210px !important;
  max-width: 210px !important;
  min-width: 0 !important;
}

/* Search Results Unified Grid / List Overview */
html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-item-section-renderer:has(> #contents > :not([data-sift-hidden="true"])) > #contents {
  margin-top: 12px !important;
  margin-bottom: 24px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchDirectChildren}
) {
  min-width: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardRoots}
) {
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  margin: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) :is(ytd-playlist-renderer, ytd-radio-renderer) > #menu:empty {
  display: none !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardMetadataSlots}
) {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  margin: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchPrimaryContainers
    .flatMap((c) => {
      const w = `${c} > ytd-video-renderer > #dismissible > .text-wrapper`;
      return [
        `${w} ytd-badge-supported-renderer.badges:not(:has(.badge-style-type-live-now-alternate))`,
        `${w} ytd-badge-supported-renderer.badges .badge:not(.badge-style-type-live-now-alternate)`,
        `${w} > #badges:not(:has(.badge-style-type-live-now-alternate))`,
        `${w} > badge-shape`,
      ];
    })
    .join(',\n  ')}
) {
  display: none !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchPrimaryContainers.map((c) => `${c} > ytd-video-renderer #channel-info`).join(',\n  ')}
) {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 4px 0 0 0 !important;
  min-height: 22px !important;
  overflow: hidden !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchPrimaryContainers
    .map((c) => `${c} > ytd-video-renderer #channel-info :is(#channel-thumbnail, yt-img-shadow, yt-avatar-shape)`)
    .join(',\n  ')}
) {
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  margin-right: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchPrimaryContainers.map((c) => `${c} > ytd-video-renderer #channel-info img`).join(',\n  ')}
) {
  width: 20px !important;
  height: 20px !important;
  object-fit: cover !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchPrimaryContainers.map((c) => `${c} > ytd-video-renderer #video-title`).join(',\n  ')}
) {
  max-height: none !important;
  display: -webkit-box !important;
  -webkit-line-clamp: 2 !important;
  -webkit-box-orient: vertical !important;
  overflow: hidden !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer {
  width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 12px 16px !important;
  border: 1px solid rgba(128, 128, 128, 0.22) !important;
  border-radius: 12px !important;
  box-sizing: border-box !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer #content-section {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  gap: 16px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer #avatar-section {
  flex: 0 0 64px !important;
  width: 64px !important;
  min-width: 64px !important;
  max-width: 64px !important;
  height: 64px !important;
  margin: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  overflow: hidden !important;
  border-radius: 50% !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer :is(#avatar-section a#main-link, #avatar, #avatar yt-img-shadow, yt-img-shadow#avatar) {
  width: 64px !important;
  height: 64px !important;
  min-width: 64px !important;
  max-width: 64px !important;
  margin: 0 !important;
  overflow: hidden !important;
  border-radius: 50% !important;
  display: block !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer #avatar img {
  width: 64px !important;
  height: 64px !important;
  object-fit: cover !important;
  border-radius: 50% !important;
  display: block !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-channel-renderer #info-section {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 16px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"] ytd-search:not([hidden]) ytd-shelf-renderer {
  width: 100% !important;
  margin: 8px 0 0 0 !important;
  padding-top: 16px !important;
  border-top: 1px solid rgba(128, 128, 128, 0.2) !important;
}

/* Search Grid Mode */
html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchContainerList}
) {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)) !important;
  gap: 40px 20px !important;
  align-items: stretch !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchNonCardChildren}
) {
  grid-column: 1 / -1 !important;
  width: 100% !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchPrimaryContainers
    .map(
      (c) =>
        `${c} > :is(yt-did-you-mean-renderer, ytd-showing-results-for-renderer, ytd-clarification-renderer, ytd-search-header-renderer)`,
    )
    .join(',\n  ')}
) {
  order: -3 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchPrimaryContainers.map((c) => `${c} > ytd-channel-renderer`).join(',\n  ')}
) {
  order: -2 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchPrimaryContainers
    .map(
      (c) =>
        `${c} > :not(ytd-video-renderer):not(yt-lockup-view-model):not(ytd-playlist-renderer):not(ytd-radio-renderer):not(ytd-channel-renderer):not(yt-did-you-mean-renderer):not(ytd-showing-results-for-renderer):not(ytd-clarification-renderer):not(ytd-search-header-renderer):not(ytd-continuation-item-renderer)`,
    )
    .join(',\n  ')}
) {
  order: 2 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchPrimaryContainers.map((c) => `${c} > ytd-continuation-item-renderer`).join(',\n  ')}
) {
  order: 5 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardRoots}
) {
  height: 100% !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardFlexContainers}
) {
  height: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: stretch !important;
  justify-content: flex-start !important;
  gap: 8px !important;
  width: 100% !important;
  min-width: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardMediaSlots}
) {
  flex: 0 0 auto !important;
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  height: auto !important;
  margin: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardMetadataSlots}
) {
  width: 100% !important;
}

/* Search List Mode */
html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] :is(
  ${searchContainerList}
) {
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] :is(
  ${searchCardFlexContainers}
) {
  display: flex !important;
  flex-direction: row !important;
  align-items: flex-start !important;
  gap: 16px !important;
  width: 100% !important;
  min-width: 0 !important;
}

html[${ROOT_ATTRS.cleanSearchResults}="true"][${ROOT_ATTRS.subsList}="true"] :is(
  ${searchCardMediaSlots}
) {
  flex: 0 0 210px !important;
  width: 210px !important;
  max-width: 210px !important;
  min-width: 0 !important;
  height: auto !important;
  margin: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

/* Title-First Emphasis across Subscriptions, Channel, and Clean Search */
:is(
  ${subsTitleFirstBrowseScopes}
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model) ${titleSelectors} {
  font-size: 1.75rem !important;
  line-height: 1.3 !important;
  font-weight: 600 !important;
}

html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardTitles}
) {
  font-size: 1.6rem !important;
  line-height: 1.3 !important;
  font-weight: 600 !important;
}

:is(
  ${subsTitleFirstBrowseScopes}
) :is(ytd-rich-item-renderer ytd-thumbnail, ytd-grid-video-renderer ytd-thumbnail, ${lockupMediaSlot}),
html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardMediaSlots}
) {
  opacity: 0.86;
  filter: saturate(0.75);
  transition: opacity 0.15s ease, filter 0.15s ease;
}

:is(
  ${subsTitleFirstBrowseScopes}
) :is(ytd-rich-item-renderer:hover ytd-thumbnail, ytd-grid-video-renderer:hover ytd-thumbnail, yt-lockup-view-model:hover > div > ${lockupMediaSlotInner}),
html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardHoverMediaSlots}
) {
  opacity: 1;
  filter: none;
}

:is(
  ${subsTitleFirstGridBrowseScopes}
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, yt-lockup-view-model > div) {
  display: flex !important;
  flex-direction: column-reverse !important;
  justify-content: flex-start !important;
  align-items: stretch !important;
  gap: 8px !important;
}

/* Keep each title glued to its own thumbnail and push the next card clearly away. */
:is(
  ${subsTitleFirstGridBrowseScopes}
) :is(#dismissible.ytd-rich-grid-media > #details, ytd-grid-video-renderer #details, ${lockupMetadataSlot}) {
  margin: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

:is(
  ${subsTitleFirstGridBrowseScopes}
) ytd-rich-item-renderer {
  margin-top: 0 !important;
  margin-bottom: 44px !important;
}

:is(
  ${subsTitleFirstBrowseScopes}
) :is(ytd-rich-item-renderer, ytd-grid-video-renderer, yt-lockup-view-model) ${titleSelectors},
html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardTitles}
) {
  max-height: none !important;
  display: -webkit-box !important;
  -webkit-line-clamp: 2 !important;
  -webkit-box-orient: vertical !important;
  overflow: hidden !important;
}

html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardFlexContainers}
) {
  display: flex !important;
  flex-direction: column-reverse !important;
  align-items: stretch !important;
  justify-content: flex-start !important;
  gap: 8px !important;
}

:is(
  ${subsTitleFirstGridBrowseScopes}
) :is(ytd-rich-item-renderer ytd-thumbnail, ytd-grid-video-renderer ytd-thumbnail, ${lockupMediaSlot}) {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  align-self: stretch !important;
}

html[${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"]:not([${ROOT_ATTRS.subsList}="true"]) :is(
  ${searchCardMediaSlots}
) {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
}

:is(
  ${subsTitleFirstListBrowseScopes}
) :is(#dismissible.ytd-rich-grid-media, ytd-grid-video-renderer #dismissible, yt-lockup-view-model > div),
html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardFlexContainers}
) {
  flex-direction: row-reverse !important;
  justify-content: space-between !important;
}

:is(
  ${subsTitleFirstListBrowseScopes}
) :is(ytd-rich-item-renderer ytd-thumbnail, ytd-grid-video-renderer ytd-thumbnail, ${lockupMediaSlot}),
html[${ROOT_ATTRS.subsList}="true"][${ROOT_ATTRS.subsTitleFirst}="true"][${ROOT_ATTRS.cleanSearchResults}="true"] :is(
  ${searchCardMediaSlots}
) {
  flex: 0 0 150px !important;
  width: 150px !important;
  max-width: 150px !important;
  min-width: 0 !important;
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
