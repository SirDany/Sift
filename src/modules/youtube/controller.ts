import { browser } from 'wxt/browser';
import { computeEffectiveState, YOUTUBE_RESTRICTION_KEYS } from '../../core/restrictions';
import type { EffectiveState } from '../../core/types';
import { createSpaNavigationWatcher } from '../../navigation/spa';
import { loadState, subscribeStateChanges } from '../../storage/store';
import { ensureYouTubeStyles, syncRootYouTubeAttributes } from './css';
import { applyYouTubeDomRestrictions, type AutoplayGuard } from './dom';
import { classifyYouTubeUrl, evaluateYouTubeNavigation } from './routes';

function buildBlockedPageUrl(restrictionId: string, reason: string): string {
  const path = `/blocked.html?module=youtube&restriction=${encodeURIComponent(
    restrictionId,
  )}&reason=${encodeURIComponent(reason)}`;
  return browser.runtime.getURL(path as '/blocked.html');
}

export function startYouTubeController(): () => void {
  let effective: EffectiveState | null = null;
  let scheduledDomPass: number | null = null;
  let lastUrlHref = window.location.href;
  const autoplayGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 };
  const observedOverviewRoots = new Set<Element>();

  const isWatchedProgressTarget = (node: Node): boolean => {
    if (!(node instanceof Element)) {
      return false;
    }
    if (node.id === 'progress') {
      return true;
    }
    const className = typeof node.className === 'string' ? node.className : '';
    if (/progress/i.test(className)) {
      return true;
    }
    return Boolean(
      node.closest(
        'ytd-thumbnail-overlay-resume-playback-renderer, ytw-thumbnail-overlay-resume-playback-renderer, yt-thumbnail-overlay-progress-bar-view-model, thumbnail-overlay-progress-bar-view-model',
      ),
    );
  };

  const enforceNavigation = (url: URL): boolean => {
    if (!effective) {
      return false;
    }
    const decision = evaluateYouTubeNavigation(url, effective);
    if (decision.action === 'redirect') {
      if (url.href !== decision.targetUrl) {
        window.location.replace(decision.targetUrl);
        return true;
      }
    } else if (decision.action === 'block') {
      window.location.replace(
        buildBlockedPageUrl(decision.restrictionId, decision.reason),
      );
      return true;
    }
    return false;
  };

  const scheduleDomPass = (): void => {
    if (scheduledDomPass !== null) {
      return;
    }
    scheduledDomPass = window.setTimeout(() => {
      scheduledDomPass = null;
      if (window.location.href !== lastUrlHref) {
        lastUrlHref = window.location.href;
      }
      applyAll();
    }, 60);
  };

  const watchedAttrObserver = new MutationObserver((mutations) => {
    if (mutations.some((m) => isWatchedProgressTarget(m.target))) {
      scheduleDomPass();
    }
  });

  const syncWatchedAttrObserver = (url: URL): void => {
    const kind = classifyYouTubeUrl(url);
    const isOverview = kind === 'subscriptions' || kind === 'search' || kind === 'channel';
    const dimEnabled = Boolean(
      effective &&
        effective.masterActive &&
        effective.sites.youtube.enabled &&
        effective.restrictions[YOUTUBE_RESTRICTION_KEYS.dimWatchedVideos],
    );

    if (!isOverview || !dimEnabled) {
      if (observedOverviewRoots.size > 0) {
        watchedAttrObserver.disconnect();
        observedOverviewRoots.clear();
      }
      return;
    }

    const roots = Array.from(
      document.querySelectorAll('ytd-search:not([hidden]), ytd-browse:not([hidden])'),
    );
    const unchanged =
      roots.length === observedOverviewRoots.size &&
      roots.every((r) => observedOverviewRoots.has(r));
    if (unchanged) {
      return;
    }

    watchedAttrObserver.disconnect();
    observedOverviewRoots.clear();
    for (const root of roots) {
      watchedAttrObserver.observe(root, {
        attributes: true,
        attributeFilter: ['style'],
        subtree: true,
      });
      observedOverviewRoots.add(root);
    }
  };

  const applyAll = (): void => {
    if (!effective) {
      return;
    }
    const currentUrl = new URL(window.location.href);
    if (enforceNavigation(currentUrl)) {
      return;
    }
    ensureYouTubeStyles(document);
    syncRootYouTubeAttributes(document, effective, currentUrl);
    applyYouTubeDomRestrictions(document, currentUrl, effective, autoplayGuard);
    syncWatchedAttrObserver(currentUrl);
  };

  const refreshState = async (): Promise<void> => {
    const persisted = await loadState();
    effective = computeEffectiveState(persisted.config, persisted.unlockState, Date.now());
    applyAll();
  };

  // Inject base stylesheet immediately at document_start to minimize FOUC.
  ensureYouTubeStyles(document);
  void refreshState();

  const stopSpa = createSpaNavigationWatcher((url) => {
    lastUrlHref = url.href;
    if (enforceNavigation(url)) {
      return;
    }
    scheduleDomPass();
  });

  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrlHref) {
      lastUrlHref = window.location.href;
      if (enforceNavigation(new URL(lastUrlHref))) {
        return;
      }
    }
    scheduleDomPass();
  });

  const target = document.documentElement ?? document;
  observer.observe(target, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden'],
  });

  const stopStorageSub = subscribeStateChanges(() => {
    void refreshState();
  });

  // Periodic lightweight expiry check only when a temporary unlock is active.
  const expiryTimer = window.setInterval(() => {
    if (effective && effective.activeUnlocks.length > 0) {
      void refreshState();
    }
  }, 5_000);

  return () => {
    stopSpa();
    observer.disconnect();
    watchedAttrObserver.disconnect();
    observedOverviewRoots.clear();
    stopStorageSub();
    window.clearInterval(expiryTimer);
    if (scheduledDomPass !== null) {
      window.clearTimeout(scheduledDomPass);
    }
  };
}
