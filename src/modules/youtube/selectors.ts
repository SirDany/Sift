/**
 * Centralized, documented selector registry for YouTube Desktop and Mobile (`m.youtube.com`).
 *
 * Guidelines for maintenance:
 * - Prefer semantic attributes (`is-shorts`, `page-subtype="home"`, `href^="/shorts/"`,
 *   `aria-checked`) over brittle generated class names.
 * - Pair structural selectors with semantic verification in `dom.ts` so changes to
 *   YouTube's layout fail open rather than hiding subscriptions, search, or playback.
 */
export const YOUTUBE_SELECTORS = {
  /**
   * Direct Shorts shelf containers across desktop and mobile YouTube.
   * Fallback generic shelf tags (`ytd-rich-shelf-renderer`, `grid-shelf-view-model`)
   * are verified semantically before hiding.
   */
  shortsShelfDirect: [
    'ytd-reel-shelf-renderer',
    'ytd-rich-shelf-renderer[is-shorts]',
    'ytm-reel-shelf-renderer',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
  ],
  shortsShelfCandidates: [
    'ytd-rich-shelf-renderer',
    'grid-shelf-view-model',
    'ytm-rich-section-renderer',
  ],

  /**
   * Navigation entries pointing to Shorts in the left sidebar, mini guide,
   * channel tabs, and mobile bottom pivot bar.
   */
  shortsNavLinks: [
    'ytd-guide-entry-renderer a[title="Shorts"]',
    'ytd-mini-guide-entry-renderer a[title="Shorts"]',
    'ytd-guide-entry-renderer a[href="/shorts"]',
    'ytd-mini-guide-entry-renderer a[href="/shorts"]',
    'yt-tab-shape[tab-title="Shorts"]',
    'tp-yt-paper-tab',
    'ytm-pivot-bar-item-renderer',
  ],

  /**
   * Feed/search video card containers that may contain a Shorts link (`/shorts/<id>`).
   */
  videoCardContainers: [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-compact-video-renderer',
    'yt-lockup-view-model',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
  ],

  /**
   * Anchor selector used to detect Shorts links inside cards, shelves, or nav items.
   */
  shortsAnchor: 'a[href="/shorts"], a[href^="/shorts/"]',

  /**
   * Playables shelves and navigation links.
   */
  playablesCandidates: [
    'ytd-rich-shelf-renderer',
    'grid-shelf-view-model',
    'ytd-guide-entry-renderer',
    'ytm-rich-section-renderer',
  ],
  playablesAnchor: 'a[href^="/playables"], a[href*="/gaming/playables"]',

  /**
   * Homepage recommendation container (`/`). Must NOT match `/feed/subscriptions`.
   */
  homeFeed: [
    'ytd-browse[page-subtype="home"]',
    'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
    'ytm-browse[page-subtype="home"]',
  ],

  /**
   * Left sidebar and mini-guide Home button entries (excludes masthead logo).
   */
  homeNavEntries: ['ytd-guide-entry-renderer', 'ytd-mini-guide-entry-renderer'],
  homeNavAnchor: 'a#endpoint[href="/"], a[href="/"]',

  /**
   * Protected guide sections (Subscriptions, You / History / Playlists, Settings)
   * that must never be hidden when removing Explore or More from YouTube.
   */
  protectedGuideSectionAnchor:
    'a[href^="/feed/subscriptions"], a[href^="/feed/history"], a[href^="/feed/playlists"], a[href^="/feed/you"], a[href^="/feed/library"], a[href="/account"], a[href="/reporthistory"]',

  /**
   * Explore / Trending and "More from YouTube" navigation entries and sidebar sections.
   * Semantic checks ensure Subscriptions, You, and Settings sections are never affected.
   */
  exploreGuideEntries: [
    'ytd-guide-entry-renderer',
    'ytd-mini-guide-entry-renderer',
    'ytm-pivot-bar-item-renderer',
  ],
  exploreGuideSections: ['ytd-guide-section-renderer'],
  exploreAnchor:
    'a[href="/feed/trending"], a[href^="/feed/trending?"], a[href="/feed/explore"], a[href="/trending"], a[href="/explore"], a[href="/gaming"], a[href^="/gaming/"], a[href="/podcasts"], a[href^="/feed/podcasts"], a[href^="/feed/storefront"], a[href^="/feed/news"], a[href^="/feed/courses"], a[href^="/feed/shopping"], a[href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ"], a[href="/channel/UC4R8DWoMoI7CAwX8_LjQHig"], a[href="/channel/UCOpNcN46UbXVtpKMrmU4Abg"], a[href="/channel/UCYfdidRxbB8Qhf0Nx7ioOYw"], a[href="/channel/UCEgdi0XIXXZ-qJOFPf4JSKw"], a[href="/channel/UCtFRv9O2AHqOZjjynzrv-xg"], a[href="/channel/UCrpQ4p1Ql_hG8rKXIKM1MOQ"]',
  exploreSectionTitles: [
    'explore',
    'entdecken',
    'explorer',
    'explorar',
    'esplora',
    'ontdekken',
    'odkrywaj',
  ],

  /**
   * "More from YouTube" external product links (Premium, Music, Kids, Studio, TV).
   */
  moreFromYouTubeAnchor:
    'a[href="/premium"], a[href^="/premium?"], a[href*="studio.youtube.com"], a[href*="music.youtube.com"], a[href*="youtubekids.com"], a[href*="tv.youtube.com"]',
  moreFromYouTubeSectionTitles: [
    'more from youtube',
    'mehr von youtube',
    'autres contenus youtube',
    'más de youtube',
    'altro da youtube',
    'meer van youtube',
  ],

  /**
   * Player end-screen cards, overlays, and autonav up-next overlay.
   */
  endScreens: [
    '.ytp-ce-element',
    '.html5-endscreen',
    '.ytp-endscreen-content',
    '.ytp-suggestion-set',
    '.ytp-autonav-endscreen-upnext-container',
  ],

  /**
   * Player autoplay toggle button (checked state means autoplay is ON).
   */
  autoplayToggleEnabled: [
    'button.ytp-autonav-toggle-button[aria-checked="true"]',
    '.ytp-autonav-toggle-button[aria-checked="true"]',
  ],
  autoplayContainer: ['.ytp-autonav-toggle-button-container'],

  /**
   * Video comments section on watch pages (optional distraction control).
   */
  comments: [
    '#comments',
    'ytd-comments#comments',
    'ytm-comment-section-header-renderer',
    'ytm-comments-entry-point-header-renderer',
  ],

  /**
   * Live chat container on watch pages / premieres (optional distraction control).
   */
  liveChat: ['#chat-container', 'ytd-live-chat-frame', '#chat'],

  /**
   * Recommendation Mixes / Radio playlists (`start_radio=1` or `list=RD...`).
   */
  mixDirect: ['ytd-radio-renderer', 'ytd-compact-radio-renderer'],
  mixCandidates: [
    'ytd-rich-item-renderer',
    'ytd-compact-video-renderer',
    'yt-lockup-view-model',
    'ytm-compact-radio-renderer',
  ],
  mixAnchor: 'a[href*="start_radio=1"], a[href*="list=RD"]',

  /**
   * Contextual related videos sidebar on `/watch`. Kept visible by default!
   */
  relatedSidebar: [
    '#secondary #related',
    'ytd-watch-next-secondary-results-renderer',
    '#related',
  ],
  relatedVideoItems: [
    '#secondary #related ytd-compact-video-renderer',
    '#secondary #related yt-lockup-view-model',
    'ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer',
    'ytd-watch-next-secondary-results-renderer yt-lockup-view-model',
  ],

  /**
   * Watch page current video channel owner link (used when relatedVideosMode === 'same-channel').
   */
  watchOwnerChannelLinks: [
    'ytd-watch-metadata ytd-video-owner-renderer a[href^="/@"]',
    'ytd-watch-metadata ytd-video-owner-renderer a[href^="/channel/"]',
    'ytd-watch-metadata ytd-channel-name a[href]',
    '#owner ytd-channel-name a[href]',
  ],

  /**
   * Subscriptions browse container and video card renderers.
   */
  subscriptionsBrowse: 'ytd-browse[page-subtype="subscriptions"]',
  subscriptionsCards: [
    'ytd-rich-item-renderer',
    'ytd-grid-video-renderer',
    'ytd-video-renderer',
  ],
  feedCards: [
    'ytd-rich-item-renderer',
    'ytd-grid-video-renderer',
    'ytd-video-renderer',
    'yt-lockup-view-model',
    'ytm-video-with-context-renderer',
    'ytd-compact-video-renderer',
  ],

  /**
   * Thumbnail watch-progress indicators used to dim videos watched >= 60%.
   */
  watchedProgressSegments: [
    'ytd-thumbnail-overlay-resume-playback-renderer #progress',
    'ytw-thumbnail-overlay-resume-playback-renderer [style*="width"]',
    '.ytwThumbnailOverlayResumePlaybackRendererThumbnailOverlayResumePlaybackProgress',
    'yt-thumbnail-overlay-progress-bar-view-model [style*="width"]',
    'thumbnail-overlay-progress-bar-view-model [style*="width"]',
    '.ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment',
    '[class*="ProgressBarSegment" i]',
    '[class*="progress-bar-segment" i]',
    '[class*="watched-progress-bar-segment" i]',
    '[class*="ResumePlaybackProgress" i]',
    '[class*="resume-playback-progress" i]',
  ],
  watchedStatusOverlays: ['ytd-thumbnail-overlay-playback-status-renderer'],

  /**
   * Metadata containers and spans under subscription video titles (views, upload date, etc.).
   * Covers Polymer `#metadata-line`, ViewModel metadata blocks, and compact icon-only counters.
   */
  subscriptionMetadataContainers: [
    'yt-content-metadata-view-model',
    'yt-lockup-metadata-view-model',
    'ytd-video-meta-block',
    '#metadata-line',
    '#metadata',
  ],
  subscriptionMetadataItems: [
    '#metadata-line span.inline-metadata-item',
    'ytd-video-meta-block #metadata-line span',
    'yt-content-metadata-view-model span',
    'yt-lockup-metadata-view-model span',
    '.yt-content-metadata-view-model-wiz__metadata-row span',
    '.ytContentMetadataViewModelMetadataRow span',
  ],

  /**
   * Collaboration video indicators on subscription cards (avatar stacks and multi-channel bylines).
   */
  collabAvatarStacks: [
    'yt-avatar-stack-view-model',
    '[class*="avatar-stack"]',
    '[class*="AvatarStack"]',
  ],
  collabBylineContainers: [
    'ytd-channel-name',
    '#byline-container',
    '.yt-content-metadata-view-model-wiz__metadata-row:first-child',
    '.ytContentMetadataViewModelMetadataRow:first-child',
  ],

  /**
   * Watch-page engagement UI: segmented like/dislike buttons and view counters.
   */
  watchLikeDislike: [
    'segmented-like-dislike-button-view-model',
    'ytd-segmented-like-dislike-button-renderer',
    'like-button-view-model',
    'dislike-button-view-model',
    'ytm-slim-video-action-bar-renderer segmented-like-dislike-button-view-model',
  ],
  watchViewCountDirect: [
    'ytd-video-view-count-renderer',
    'view-count-factoid-renderer',
    '#count.ytd-video-primary-info-renderer',
    '.view-count',
    'ytd-watch-info-text tp-yt-paper-tooltip',
  ],
  watchInfoTextSpans: [
    'ytd-watch-info-text span',
    'ytd-watch-metadata #info span',
    'ytd-watch-metadata #info-container span',
    '#description-inner #info span',
    'ytm-slim-video-information-renderer span',
  ],

  /**
   * Search-page video descriptions (hidden when cleanSearchResults is enabled).
   */
  searchDescriptions: [
    'ytd-search ytd-video-renderer .metadata-snippet-container',
    'ytd-search ytd-video-renderer .metadata-snippet-container-one-line',
    'ytd-search ytd-video-renderer .metadata-snippet-text',
    'ytd-search ytd-video-renderer .metadata-snippet-text-navigation',
    'ytd-search ytd-video-renderer #description-text',
    'ytd-search ytd-video-renderer #expandable-metadata',
    'ytd-search ytd-video-renderer ytd-expandable-metadata-renderer',
    'ytd-search ytd-video-renderer yt-formatted-string.metadata-snippet-text',
    'ytd-search yt-lockup-view-model .yt-lockup-metadata-view-model__description',
    'ytd-search yt-lockup-view-model .yt-lockup-metadata-view-model-wiz__description',
    'ytd-search yt-lockup-view-model .yt-lockup-view-model__description',
    'ytd-search yt-lockup-view-model .ytLockupMetadataViewModelDescription',
    'ytd-search :is(ytd-video-renderer, yt-lockup-view-model) yt-description-preview-view-model',
    'ytd-search :is(ytd-video-renderer, yt-lockup-view-model) yt-inline-player-read-more-view-model',
    'ytd-search yt-lockup-view-model yt-lockup-metadata-view-model [class*="description" i]',
    'ytd-search ytd-video-renderer .text-wrapper [class*="metadata-snippet" i]',
    // ViewModel lockups render the snippet as an extra metadata row after byline + views/date.
    'ytd-search yt-lockup-view-model .yt-content-metadata-view-model__metadata-row:nth-child(n+3)',
    'ytd-search yt-lockup-view-model .yt-content-metadata-view-model-wiz__metadata-row:nth-child(n+3)',
    'ytd-search yt-lockup-view-model .ytContentMetadataViewModelMetadataRow:nth-child(n+3)',
    'ytd-search ytd-channel-renderer #description',
    'ytd-search ytd-movie-renderer #description-text',
    'ytd-search ytd-movie-renderer .description-text',
    'ytd-search ytd-show-renderer #description-text',
  ],

  /**
   * Direct channel popularity / subscriber count selectors across Watch, Search, and Channel headers.
   * Deliberately excludes the About/Details modal (`ytd-about-channel-renderer`).
   */
  channelStatDirect: [
    'ytd-watch-metadata #owner-sub-count',
    '#owner #owner-sub-count',
    'ytd-video-owner-renderer #owner-sub-count',
    'ytd-grid-channel-renderer #subscriber-count',
    'ytm-slim-owner-renderer .slim-owner-sub-count',
    'ytd-c4-tabbed-header-renderer #subscriber-count',
    'ytd-c4-tabbed-header-renderer #videos-count',
    '#channel-header #subscriber-count',
    '#channel-header #videos-count',
  ],
  channelHeaderMetadataContainers: [
    'yt-page-header-renderer yt-content-metadata-view-model',
    'yt-page-header-view-model yt-content-metadata-view-model',
    'ytd-c4-tabbed-header-renderer #meta',
    'ytd-channel-renderer',
    'ytd-grid-channel-renderer',
  ],
  channelStatsExcludedAncestors:
    'ytd-about-channel-renderer, tp-yt-paper-dialog, ytd-engagement-panel-section-list-renderer',
} as const;
