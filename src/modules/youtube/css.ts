import type { EffectiveState } from '../../core/types';
import { YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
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

  return `
/* Sift YouTube intentional-consumption rules */
[data-sift-hidden="true"],
[data-sift-related-filtered="true"] {
  display: none !important;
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
`.trim();
}

export function ensureYouTubeStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ELEMENT_ID)) {
    return;
  }
  const style = doc.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = buildYouTubeStylesheet();
  const target = doc.head ?? doc.documentElement;
  target?.appendChild(style);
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
): void {
  const root = doc.documentElement;
  if (!root) {
    return;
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

  if (ytActive) {
    root.setAttribute(ROOT_ATTRS.relatedMode, effective.relatedVideosMode);
  } else {
    root.setAttribute(ROOT_ATTRS.relatedMode, 'all');
  }
}
