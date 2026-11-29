import { YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
import type { EffectiveState } from '../../core/types';
import { classifyYouTubeUrl, isExplicitPlaylistUrl } from './routes';
import { YOUTUBE_SELECTORS } from './selectors';

const HIDDEN_ATTR = 'data-sift-hidden';
const HIDDEN_REASON_ATTR = 'data-sift-reason';
const PREV_DISPLAY_ATTR = 'data-sift-prev-display';
const PREV_DISPLAY_PRIORITY_ATTR = 'data-sift-prev-display-priority';
const RELATED_FILTERED_ATTR = 'data-sift-related-filtered';
const WATCHED_DIMMED_ATTR = 'data-sift-watched-dimmed';

const VIEW_COUNT_TEXT_RE =
  /^(?:[\d.,\s\u00a0\u202f]+(?:[kmb]|thousand|million|billion|tausend|millionen|milliarden|mille|millions|millones|tsd\.?|mio\.?|mrd\.?|mil\.?|mln\.?|md\.?|mld\.?)?\s*(?:de\s+)?(?:views?|aufrufe?|vues?|vistas?|visualizzazioni|visualiza[çc][õo]es|weergaven|wy[śs]wietle[ńn]|watching|waiting|zuschauer|wartende)|no\s+views|keine\s+aufrufe|aucune\s+vue|sin\s+vistas)$/i;

const COMPACT_VIEW_NUMBER_RE =
  /^\d[\d.,\s\u00a0\u202f]*(?:[kmb]|tsd\.?|mio\.?|mrd\.?|mil\.?|mln\.?|md\.?|mld\.?)?$/i;

const RELATIVE_TIME_HINT_RE =
  /\b(?:\d+\s*(?:[smhdwy]|mo|min|mins|hr|hrs|sec|secs|std\.?|tag(?:en?)?|wochen?|monat(?:en?)?|jahr(?:en?)?|hours?|days?|weeks?|months?|years?)\b|\bago\b|\bvor\b|\bil y a\b|\bhace\b)/i;

const COLLAB_BYLINE_TEXT_RE =
  /\b(?:and|und|et|y|e|en)\s+\d+\s+(?:more|others?|weitere[rn]?|autres?|m[aá]s|altri|meer)\b/i;

const CHANNEL_STAT_TEXT_RE =
  /^(?:[\d.,\s\u00a0\u202f]+(?:[kmb]|thousand|million|billion|tausend|millionen|milliarden|mille|millions|millones|tsd\.?|mio\.?|mrd\.?|mil\.?|mln\.?|md\.?|mld\.?)?\s*(?:de\s+)?(?:subscribers?|abonnenten|abonn[ée]s|suscriptores|iscritti|geabonneerden|subskrybent[oó]w|videos?|vid[ée]os|v[ií]deos|views?|aufrufe?|vues?|vistas?|visualizzazioni)|no\s+subscribers?|keine\s+abonnenten|aucun\s+abonn[ée]|sin\s+suscriptores)$/i;

function markHidden(el: Element, reason: string): void {
  if (!el.hasAttribute(HIDDEN_ATTR) && 'style' in el) {
    const style = (el as HTMLElement).style;
    const prevDisplay = style.getPropertyValue('display');
    const prevPriority = style.getPropertyPriority('display');
    if (prevDisplay) {
      el.setAttribute(PREV_DISPLAY_ATTR, prevDisplay);
      if (prevPriority) {
        el.setAttribute(PREV_DISPLAY_PRIORITY_ATTR, prevPriority);
      }
    }
    style.setProperty('display', 'none', 'important');
  }
  el.setAttribute(HIDDEN_ATTR, 'true');
  el.setAttribute(HIDDEN_REASON_ATTR, reason);
}

function clearHiddenByReason(doc: Document, reason: string): void {
  const elements = doc.querySelectorAll(`[${HIDDEN_REASON_ATTR}="${reason}"]`);
  for (const el of elements) {
    el.removeAttribute(HIDDEN_ATTR);
    el.removeAttribute(HIDDEN_REASON_ATTR);
    if ('style' in el) {
      const style = (el as HTMLElement).style;
      const prevDisplay = el.getAttribute(PREV_DISPLAY_ATTR);
      const prevPriority = el.getAttribute(PREV_DISPLAY_PRIORITY_ATTR) ?? '';
      if (prevDisplay) {
        style.setProperty('display', prevDisplay, prevPriority);
      } else {
        style.removeProperty('display');
      }
      el.removeAttribute(PREV_DISPLAY_ATTR);
      el.removeAttribute(PREV_DISPLAY_PRIORITY_ATTR);
    }
  }
}

function queryAllSafe(root: ParentNode, selectors: readonly string[]): Element[] {
  const seen = new Set<Element>();
  const results: Element[] = [];
  for (const selector of selectors) {
    try {
      const nodes = root.querySelectorAll(selector);
      for (const node of nodes) {
        if (!seen.has(node)) {
          seen.add(node);
          results.push(node);
        }
      }
    } catch {
      // Ignore selector syntax incompatibilities across older browser engines.
    }
  }
  return results;
}

function applyShortsDom(doc: Document, enabled: boolean): void {
  clearHiddenByReason(doc, 'shorts');
  if (!enabled) {
    return;
  }

  for (const el of queryAllSafe(doc, YOUTUBE_SELECTORS.shortsShelfDirect)) {
    markHidden(el, 'shorts');
  }

  for (const shelf of queryAllSafe(doc, YOUTUBE_SELECTORS.shortsShelfCandidates)) {
    const hasShortsAttr = shelf.hasAttribute('is-shorts');
    const hasShortsLink = Boolean(shelf.querySelector(YOUTUBE_SELECTORS.shortsAnchor));
    const titleEl = shelf.querySelector('#title, h2, span#title');
    const titleText = titleEl?.textContent?.trim().toLowerCase() ?? '';
    if (hasShortsAttr || hasShortsLink || titleText === 'shorts') {
      markHidden(shelf, 'shorts');
    }
  }

  for (const card of queryAllSafe(doc, YOUTUBE_SELECTORS.videoCardContainers)) {
    if (card.querySelector(YOUTUBE_SELECTORS.shortsAnchor)) {
      markHidden(card, 'shorts');
    }
  }

  for (const navEl of queryAllSafe(doc, YOUTUBE_SELECTORS.shortsNavLinks)) {
    const text = navEl.textContent?.trim().toLowerCase() ?? '';
    const href = navEl.getAttribute('href') ?? '';
    const tabTitle = navEl.getAttribute('tab-title')?.toLowerCase() ?? '';
    const hasShortsAnchor = Boolean(navEl.querySelector(YOUTUBE_SELECTORS.shortsAnchor));

    if (
      href === '/shorts' ||
      href.startsWith('/shorts/') ||
      tabTitle === 'shorts' ||
      hasShortsAnchor ||
      text === 'shorts'
    ) {
      const entry =
        navEl.closest('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer') ?? navEl;
      markHidden(entry, 'shorts');
    }
  }
}

function applyPlayablesDom(doc: Document, enabled: boolean): void {
  clearHiddenByReason(doc, 'playables');
  if (!enabled) {
    return;
  }

  for (const candidate of queryAllSafe(doc, YOUTUBE_SELECTORS.playablesCandidates)) {
    if (candidate.querySelector(YOUTUBE_SELECTORS.playablesAnchor)) {
      markHidden(candidate, 'playables');
    }
  }
}

function applyHomeNavDom(doc: Document, enabled: boolean): void {
  clearHiddenByReason(doc, 'home');
  if (!enabled) {
    return;
  }

  for (const entry of queryAllSafe(doc, YOUTUBE_SELECTORS.homeNavEntries)) {
    if (entry.querySelector(YOUTUBE_SELECTORS.homeNavAnchor)) {
      markHidden(entry, 'home');
    }
  }
}

function applyExploreDom(doc: Document, enabled: boolean): void {
  clearHiddenByReason(doc, 'explore');
  if (!enabled) {
    return;
  }

  for (const entry of queryAllSafe(doc, YOUTUBE_SELECTORS.exploreGuideEntries)) {
    if (
      entry.querySelector(YOUTUBE_SELECTORS.exploreAnchor) ||
      entry.querySelector(YOUTUBE_SELECTORS.moreFromYouTubeAnchor)
    ) {
      markHidden(entry, 'explore');
    }
  }

  const exploreTitles = new Set<string>(YOUTUBE_SELECTORS.exploreSectionTitles);
  const moreTitles = new Set<string>(YOUTUBE_SELECTORS.moreFromYouTubeSectionTitles);

  // Hide Explore and "More from YouTube" sidebar sections while never touching Subscriptions, You, or Settings.
  for (const section of queryAllSafe(doc, YOUTUBE_SELECTORS.exploreGuideSections)) {
    if (section.querySelector(YOUTUBE_SELECTORS.protectedGuideSectionAnchor)) {
      continue;
    }

    const titleText =
      section.querySelector('#guide-section-title')?.textContent?.trim().toLowerCase() ?? '';
    const hasExplore = Boolean(section.querySelector(YOUTUBE_SELECTORS.exploreAnchor));
    const hasMoreFromYt = Boolean(
      section.querySelector(YOUTUBE_SELECTORS.moreFromYouTubeAnchor),
    );

    if (
      hasExplore ||
      hasMoreFromYt ||
      exploreTitles.has(titleText) ||
      moreTitles.has(titleText)
    ) {
      markHidden(section, 'explore');
    }
  }
}

function applyMixesDom(doc: Document, enabled: boolean): void {
  clearHiddenByReason(doc, 'mixes');
  if (!enabled) {
    return;
  }

  for (const mix of queryAllSafe(doc, YOUTUBE_SELECTORS.mixDirect)) {
    markHidden(mix, 'mixes');
  }

  for (const card of queryAllSafe(doc, YOUTUBE_SELECTORS.mixCandidates)) {
    if (card.querySelector(YOUTUBE_SELECTORS.mixAnchor)) {
      markHidden(card, 'mixes');
    }
  }
}

function normalizeChannelIdentifier(rawHref: string | null): string | null {
  if (!rawHref) {
    return null;
  }
  try {
    const parsed = rawHref.startsWith('http')
      ? new URL(rawHref)
      : new URL(rawHref, 'https://www.youtube.com');
    const path = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    if (
      path.startsWith('/@') ||
      path.startsWith('/channel/') ||
      path.startsWith('/c/') ||
      path.startsWith('/user/')
    ) {
      return path;
    }
    return null;
  } catch {
    return null;
  }
}

function getWatchOwnerChannelId(doc: Document): string | null {
  for (const link of queryAllSafe(doc, YOUTUBE_SELECTORS.watchOwnerChannelLinks)) {
    const id = normalizeChannelIdentifier(link.getAttribute('href'));
    if (id) {
      return id;
    }
  }
  return null;
}

function applyRelatedVideosFilter(
  doc: Document,
  url: URL,
  mode: EffectiveState['relatedVideosMode'],
): void {
  const previouslyFiltered = doc.querySelectorAll(`[${RELATED_FILTERED_ATTR}="true"]`);
  for (const el of previouslyFiltered) {
    el.removeAttribute(RELATED_FILTERED_ATTR);
  }

  if (mode !== 'same-channel' || url.pathname.toLowerCase() !== '/watch') {
    return;
  }

  const ownerChannel = getWatchOwnerChannelId(doc);
  if (!ownerChannel) {
    // Fail open while metadata is still rendering so we do not break contextual recommendations.
    return;
  }

  for (const item of queryAllSafe(doc, YOUTUBE_SELECTORS.relatedVideoItems)) {
    const links = item.querySelectorAll('a[href]');
    let itemChannel: string | null = null;
    for (const link of links) {
      const candidate = normalizeChannelIdentifier(link.getAttribute('href'));
      if (candidate) {
        itemChannel = candidate;
        break;
      }
    }
    if (itemChannel && itemChannel !== ownerChannel) {
      item.setAttribute(RELATED_FILTERED_ATTR, 'true');
    }
  }
}

export interface AutoplayGuard {
  lastVideoKey: string | null;
  attemptsForVideo: number;
}

export function enforceAutoplayDisabled(
  doc: Document,
  url: URL,
  enabled: boolean,
  guard: AutoplayGuard,
): boolean {
  if (!enabled || url.pathname.toLowerCase() !== '/watch') {
    return false;
  }

  // Never interfere with explicit playlist playback.
  if (isExplicitPlaylistUrl(url)) {
    return false;
  }

  const videoKey = url.searchParams.get('v') ?? url.pathname;
  if (guard.lastVideoKey !== videoKey) {
    guard.lastVideoKey = videoKey;
    guard.attemptsForVideo = 0;
  }

  if (guard.attemptsForVideo >= 3) {
    return false;
  }

  for (const btn of queryAllSafe(doc, YOUTUBE_SELECTORS.autoplayToggleEnabled)) {
    if (btn instanceof HTMLElement) {
      guard.attemptsForVideo += 1;
      btn.click();
      return true;
    }
  }

  return false;
}

function getSubscriptionsRoots(doc: Document): ParentNode[] {
  return [doc];
}

function isHiddenSubtree(el: Element): boolean {
  return Boolean(el.closest('[hidden]'));
}

function isSubscriptionsPage(url: URL): boolean {
  return classifyYouTubeUrl(url) === 'subscriptions';
}

function isCardOverviewPage(url: URL): boolean {
  const kind = classifyYouTubeUrl(url);
  return kind === 'subscriptions' || kind === 'search' || kind === 'channel';
}

function matchesProgressSegmentSelector(el: Element): boolean {
  if (el.id === 'progress') {
    return true;
  }
  try {
    return el.matches(
      '[class*="ProgressBarSegment" i], [class*="progress-bar-segment" i], [class*="watched-progress-bar-segment" i], [class*="ResumePlaybackProgress" i], [class*="resume-playback-progress" i]',
    );
  } catch {
    const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    return (
      className.includes('progressbarsegment') ||
      className.includes('progress-bar-segment') ||
      className.includes('resumeplaybackprogress') ||
      className.includes('resume-playback-progress')
    );
  }
}

function parseWatchedPercent(el: Element): number | null {
  const inlineStyle = el.getAttribute('style') ?? '';
  const inlineWidth =
    (el as HTMLElement).style?.width ||
    inlineStyle.match(/width\s*:\s*([^;]+)/i)?.[1] ||
    '';
  const widthMatch = inlineWidth.trim().match(/^(\d+(?:\.\d+)?)%(?:\s*!important)?$/i);
  if (widthMatch?.[1]) {
    const value = Number(widthMatch[1]);
    if (Number.isFinite(value)) {
      return value;
    }
  }

  const inlineTransform =
    (el as HTMLElement).style?.transform ||
    inlineStyle.match(/transform\s*:\s*([^;]+)/i)?.[1] ||
    '';
  const scaleMatch = inlineTransform.match(/scaleX\(\s*(\d+(?:\.\d+)?)\s*\)/i);
  if (scaleMatch?.[1]) {
    const scale = Number(scaleMatch[1]);
    if (Number.isFinite(scale) && scale >= 0 && scale <= 1) {
      return scale * 100;
    }
  }

  const rawValueNow = el.getAttribute('aria-valuenow');
  if (rawValueNow !== null) {
    const valueNow = Number(rawValueNow);
    const rawValueMax = el.getAttribute('aria-valuemax');
    const valueMax = rawValueMax !== null ? Number(rawValueMax) : 100;
    if (Number.isFinite(valueNow) && Number.isFinite(valueMax) && valueMax > 0 && valueNow >= 0) {
      return Math.min(100, (valueNow / valueMax) * 100);
    }
  }

  if (matchesProgressSegmentSelector(el) && el.parentElement) {
    const rectWidth = el.getBoundingClientRect().width;
    const parentWidth = el.parentElement.getBoundingClientRect().width;
    if (rectWidth > 0 && parentWidth > 0) {
      return Math.min(100, (rectWidth / parentWidth) * 100);
    }
  }

  return null;
}

function applyDimWatchedDom(doc: Document, url: URL, enabled: boolean): void {
  for (const el of doc.querySelectorAll(`[${WATCHED_DIMMED_ATTR}="true"]`)) {
    el.removeAttribute(WATCHED_DIMMED_ATTR);
  }
  if (!enabled || !isCardOverviewPage(url)) {
    return;
  }

  for (const card of queryAllSafe(doc, YOUTUBE_SELECTORS.feedCards)) {
    if (
      isHiddenSubtree(card) ||
      Boolean(card.closest(YOUTUBE_SELECTORS.channelStatsExcludedAncestors)) ||
      Boolean(card.parentElement?.closest(`[${WATCHED_DIMMED_ATTR}="true"]`))
    ) {
      continue;
    }

    let dimmed = false;
    for (const seg of queryAllSafe(card, YOUTUBE_SELECTORS.watchedProgressSegments)) {
      const pct = parseWatchedPercent(seg);
      if (pct !== null && pct >= 60) {
        card.setAttribute(WATCHED_DIMMED_ATTR, 'true');
        dimmed = true;
        break;
      }
    }

    if (!dimmed) {
      for (const overlay of queryAllSafe(card, YOUTUBE_SELECTORS.watchedStatusOverlays)) {
        if (!isHiddenSubtree(overlay) && (overlay.textContent?.trim() ?? '') !== '') {
          card.setAttribute(WATCHED_DIMMED_ATTR, 'true');
          break;
        }
      }
    }
  }
}

function isDelimiterElement(el: Element | null): el is Element {
  if (!el) {
    return false;
  }
  if (el.id === 'metadata-separator') {
    return true;
  }
  const className = typeof el.className === 'string' ? el.className : '';
  if (
    el.classList?.contains('ytContentMetadataViewModelDelimiter') ||
    el.classList?.contains('yt-content-metadata-view-model-wiz__delimiter') ||
    className.includes('Delimiter') ||
    className.includes('delimiter')
  ) {
    return true;
  }
  const text = el.textContent?.trim() ?? '';
  return text === '•' || text === '·';
}

function isWhitespaceOnlySpan(el: Element | null): el is Element {
  if (!el || el.tagName.toLowerCase() !== 'span') {
    return false;
  }
  const raw = el.textContent ?? '';
  return raw.length > 0 && raw.trim() === '';
}

function isInsideExcludedMetadataContext(el: Element): boolean {
  return Boolean(
    el.closest(
      `#video-title, #video-title-link, h3, ytd-channel-name, a[href^="/watch"], a[href^="/playlist"], a[href^="/@"], a[href^="/channel/"], a[href^="/c/"], a[href^="/user/"], ytd-thumbnail, yt-thumbnail-view-model, ytd-thumbnail-overlay-time-status-renderer, badge-shape, ${YOUTUBE_SELECTORS.channelStatsExcludedAncestors}`,
    ),
  );
}

function isVerifiedBadge(el: Element): boolean {
  if (
    el.matches(
      'ytd-badge-supported-renderer, .badge-style-type-verified, [class*="verified"]',
    )
  ) {
    return true;
  }
  const ownLabel = el.getAttribute('aria-label') ?? '';
  if (/verified|bestätigt|vérifié|verificado|official/i.test(ownLabel)) {
    return true;
  }
  for (const child of el.querySelectorAll('[aria-label]')) {
    const label = child.getAttribute('aria-label') ?? '';
    if (/verified|bestätigt|vérifié|verificado|official/i.test(label)) {
      return true;
    }
  }
  return false;
}

function isInlineIconOnlyElement(el: Element | null): el is Element {
  if (!el || isVerifiedBadge(el)) {
    return false;
  }
  if ((el.textContent?.trim() ?? '') !== '') {
    return false;
  }
  const tag = el.tagName.toLowerCase();
  if (tag === 'svg' || tag === 'yt-icon' || tag === 'yt-icon-shape') {
    return true;
  }
  return Boolean(el.querySelector('svg, yt-icon, yt-icon-shape'));
}

function getOutermostSameTextContainer(
  el: Element,
  normalizedText: string,
  boundaryRoot?: Element,
): Element {
  let current = el;
  while (current.parentElement && current.parentElement !== boundaryRoot) {
    const parent = current.parentElement;
    const tag = parent.tagName.toLowerCase();
    if (tag !== 'span' && tag !== 'div' && tag !== 'yt-formatted-string') {
      break;
    }
    if (isInsideExcludedMetadataContext(parent)) {
      break;
    }
    if ((parent.textContent?.trim() ?? '') !== normalizedText) {
      break;
    }
    current = parent;
  }
  return current;
}

function hideElementAndAdjacentMarkers(
  target: Element,
  reason: string,
  hideWhitespaceSpacers = false,
): void {
  markHidden(target, reason);

  if (isInlineIconOnlyElement(target.previousElementSibling)) {
    markHidden(target.previousElementSibling, reason);
  }

  const next = target.nextElementSibling;
  const prev = target.previousElementSibling;
  if (isDelimiterElement(next) || (hideWhitespaceSpacers && isWhitespaceOnlySpan(next))) {
    markHidden(next, reason);
  } else if (
    isDelimiterElement(prev) ||
    (hideWhitespaceSpacers && isWhitespaceOnlySpan(prev))
  ) {
    markHidden(prev, reason);
  }
}

function applySubscriptionViewCountDom(
  doc: Document,
  _url: URL,
  enabled: boolean,
): void {
  clearHiddenByReason(doc, 'subs-views');
  if (!enabled) {
    return;
  }

  const root = doc;
  for (const container of queryAllSafe(
    root,
    YOUTUBE_SELECTORS.subscriptionMetadataContainers,
  )) {
    if (isHiddenSubtree(container) || isInsideExcludedMetadataContext(container)) {
      continue;
    }

    // Pass 0: Leading view-count icon + adjacent count in modern ytContentMetadataViewModel.
    for (const leadingIcon of container.querySelectorAll(
      '.ytContentMetadataViewModelLeadingIcon, .yt-content-metadata-view-model-wiz__leading-icon',
    )) {
      if (isHiddenSubtree(leadingIcon) || isInsideExcludedMetadataContext(leadingIcon)) {
        continue;
      }
      markHidden(leadingIcon, 'subs-views');
      const nextTextEl = leadingIcon.nextElementSibling;
      if (nextTextEl) {
        const nextText = nextTextEl.textContent?.trim() ?? '';
        const nextLabel = nextTextEl.getAttribute('aria-label')?.trim() ?? '';
        if (
          (nextLabel && VIEW_COUNT_TEXT_RE.test(nextLabel)) ||
          (nextText &&
            (VIEW_COUNT_TEXT_RE.test(nextText) || COMPACT_VIEW_NUMBER_RE.test(nextText)))
        ) {
          hideElementAndAdjacentMarkers(nextTextEl, 'subs-views');
        }
      }
    }

      // Pass 1: Elements carrying explicit view-count aria-labels (e.g. "65K views").
      for (const labeled of container.querySelectorAll('[aria-label]')) {
        if (isInsideExcludedMetadataContext(labeled)) {
          continue;
        }
        const label = labeled.getAttribute('aria-label')?.trim() ?? '';
        if (!label || !VIEW_COUNT_TEXT_RE.test(label)) {
          continue;
        }
        const text = labeled.textContent?.trim() ?? '';
        const target = text
          ? getOutermostSameTextContainer(labeled, text, container)
          : labeled;
        hideElementAndAdjacentMarkers(target, 'subs-views');
      }

      // Pass 2: Text nodes / spans matching localized counts or compact icon-only counts ("▷ 65K").
      const containerHasTimeHint = RELATIVE_TIME_HINT_RE.test(
        container.textContent ?? '',
      );

      for (const item of container.querySelectorAll('span, div, yt-formatted-string')) {
        if (
          item.hasAttribute(HIDDEN_ATTR) ||
          item.closest(`[${HIDDEN_ATTR}="true"]`) ||
          isInsideExcludedMetadataContext(item)
        ) {
          continue;
        }

        const text = item.textContent?.trim() ?? '';
        if (!text) {
          continue;
        }

        const isVerboseViewCount = VIEW_COUNT_TEXT_RE.test(text);
        let isCompactViewCount = false;

        if (!isVerboseViewCount && COMPACT_VIEW_NUMBER_RE.test(text)) {
          const targetCandidate = getOutermostSameTextContainer(item, text, container);
          const hasEmbeddedIcon = Boolean(
            targetCandidate.querySelector('svg, yt-icon, yt-icon-shape'),
          );
          const hasLeadingIcon = isInlineIconOnlyElement(
            targetCandidate.previousElementSibling,
          );
          if (hasEmbeddedIcon || hasLeadingIcon || containerHasTimeHint) {
            isCompactViewCount = true;
          }
        }

        if (!isVerboseViewCount && !isCompactViewCount) {
          continue;
        }

        const target = getOutermostSameTextContainer(item, text, container);
        hideElementAndAdjacentMarkers(target, 'subs-views');
      }
  }

  // Fallback pass for standalone `#metadata-line` items outside the standard containers.
  for (const item of queryAllSafe(root, YOUTUBE_SELECTORS.subscriptionMetadataItems)) {
    if (
      item.hasAttribute(HIDDEN_ATTR) ||
      isHiddenSubtree(item) ||
      isInsideExcludedMetadataContext(item)
    ) {
      continue;
    }
    const text = item.textContent?.trim() ?? '';
    if (!text || !VIEW_COUNT_TEXT_RE.test(text)) {
      continue;
    }
    const target = getOutermostSameTextContainer(item, text);
    hideElementAndAdjacentMarkers(target, 'subs-views');
  }
}

function applyCollabFilterDom(doc: Document, url: URL, enabled: boolean): void {
  clearHiddenByReason(doc, 'collab');
  if (!enabled || !isSubscriptionsPage(url)) {
    return;
  }

  for (const root of getSubscriptionsRoots(doc)) {
    for (const card of queryAllSafe(root, YOUTUBE_SELECTORS.subscriptionsCards)) {
      if (isHiddenSubtree(card)) {
        continue;
      }
      // Signal 1: Avatar stack rendered for co-uploaded / collaboration videos.
      const hasAvatarStack =
        queryAllSafe(card, YOUTUBE_SELECTORS.collabAvatarStacks).length > 0 ||
        card.querySelectorAll('yt-avatar-shape').length > 1;
      if (hasAvatarStack) {
        markHidden(card, 'collab');
        continue;
      }

      // Signal 2 & 3: Multiple distinct channel links or explicit collaborator count wording in byline.
      const distinctChannels = new Set<string>();
      let hasExplicitCollabText = false;

      for (const byline of queryAllSafe(card, YOUTUBE_SELECTORS.collabBylineContainers)) {
        const text = byline.textContent?.trim() ?? '';
        if (text && COLLAB_BYLINE_TEXT_RE.test(text)) {
          hasExplicitCollabText = true;
          break;
        }
        for (const link of byline.querySelectorAll('a[href]')) {
          const ch = normalizeChannelIdentifier(link.getAttribute('href'));
          if (ch) {
            distinctChannels.add(ch);
          }
        }
      }

      if (hasExplicitCollabText || distinctChannels.size >= 2) {
        markHidden(card, 'collab');
      }
    }
  }
}

function applyWatchEngagementDom(doc: Document, url: URL, enabled: boolean): void {
  clearHiddenByReason(doc, 'watch-engagement');
  if (!enabled || url.pathname.toLowerCase() !== '/watch') {
    return;
  }

  for (const el of queryAllSafe(doc, YOUTUBE_SELECTORS.watchLikeDislike)) {
    markHidden(el, 'watch-engagement');
  }

  for (const el of queryAllSafe(doc, YOUTUBE_SELECTORS.watchViewCountDirect)) {
    markHidden(el, 'watch-engagement');
  }

  for (const span of queryAllSafe(doc, YOUTUBE_SELECTORS.watchInfoTextSpans)) {
    const text = span.textContent?.trim() ?? '';
    if (!text) {
      continue;
    }
    const label = span.getAttribute('aria-label')?.trim() ?? '';
    const matchesCompact =
      COMPACT_VIEW_NUMBER_RE.test(text) &&
      (Boolean(span.querySelector('svg, yt-icon, yt-icon-shape')) ||
        isInlineIconOnlyElement(span.previousElementSibling));
    if (
      VIEW_COUNT_TEXT_RE.test(text) ||
      (label && VIEW_COUNT_TEXT_RE.test(label)) ||
      matchesCompact
    ) {
      const target = getOutermostSameTextContainer(span, text);
      hideElementAndAdjacentMarkers(target, 'watch-engagement', true);
    }
  }
}

function applyChannelStatsDom(doc: Document, _url: URL, enabled: boolean): void {
  clearHiddenByReason(doc, 'channel-stats');
  if (!enabled) {
    return;
  }

  for (const el of queryAllSafe(doc, YOUTUBE_SELECTORS.channelStatDirect)) {
    if (isHiddenSubtree(el) || el.closest(YOUTUBE_SELECTORS.channelStatsExcludedAncestors)) {
      continue;
    }
    hideElementAndAdjacentMarkers(el, 'channel-stats', true);
  }

  for (const container of queryAllSafe(doc, YOUTUBE_SELECTORS.channelHeaderMetadataContainers)) {
    if (
      isHiddenSubtree(container) ||
      container.closest(YOUTUBE_SELECTORS.channelStatsExcludedAncestors)
    ) {
      continue;
    }

    for (const item of container.querySelectorAll('span, yt-formatted-string, div')) {
      if (
        item.hasAttribute(HIDDEN_ATTR) ||
        item.closest(`[${HIDDEN_ATTR}="true"]`) ||
        item.closest(YOUTUBE_SELECTORS.channelStatsExcludedAncestors)
      ) {
        continue;
      }
      if (item.closest('ytd-channel-name')) {
        continue;
      }
      const text = item.textContent?.trim() ?? '';
      const label = item.getAttribute('aria-label')?.trim() ?? '';
      if (!CHANNEL_STAT_TEXT_RE.test(text) && (!label || !CHANNEL_STAT_TEXT_RE.test(label))) {
        continue;
      }
      const target = text
        ? getOutermostSameTextContainer(item, text, container)
        : item;
      hideElementAndAdjacentMarkers(target, 'channel-stats', true);
    }
  }
}

function applyCleanSearchDom(doc: Document, url: URL, enabled: boolean): void {
  clearHiddenByReason(doc, 'search-desc');
  if (!enabled || classifyYouTubeUrl(url) !== 'search') {
    return;
  }

  for (const el of queryAllSafe(doc, YOUTUBE_SELECTORS.searchDescriptions)) {
    markHidden(el, 'search-desc');
  }
}

export function applyYouTubeDomRestrictions(
  doc: Document,
  url: URL,
  effective: EffectiveState,
  autoplayGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 },
): void {
  const ytActive = effective.masterActive && effective.sites.youtube.enabled;
  const r = effective.restrictions;

  applyHomeNavDom(doc, ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideHomeFeed]));
  applyShortsDom(doc, ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideShortsUi]));
  applyPlayablesDom(
    doc,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hidePlayablesUi]),
  );
  applyExploreDom(doc, ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideExploreUi]));
  applyMixesDom(
    doc,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideRecommendationMixes]),
  );
  applyDimWatchedDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos]),
  );
  applySubscriptionViewCountDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideSubscriptionViewCounts]),
  );
  applyCollabFilterDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideCollabVideos]),
  );
  applyWatchEngagementDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideWatchEngagement]),
  );
  applyChannelStatsDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.hideChannelStats]),
  );
  applyCleanSearchDom(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.cleanSearchResults]),
  );

  applyRelatedVideosFilter(
    doc,
    url,
    ytActive ? effective.relatedVideosMode : 'all',
  );

  enforceAutoplayDisabled(
    doc,
    url,
    ytActive && Boolean(r[YOUTUBE_RESTRICTION_KEYS.disableAutoplay]),
    autoplayGuard,
  );
}
