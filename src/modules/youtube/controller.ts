import { browser } from 'wxt/browser';
import { computeEffectiveState } from '../../core/restrictions';
import type { EffectiveState } from '../../core/types';
import { createSpaNavigationWatcher } from '../../navigation/spa';
import { loadState, subscribeStateChanges } from '../../storage/store';
import { ensureYouTubeStyles, syncRootYouTubeAttributes } from './css';
import { applyYouTubeDomRestrictions, type AutoplayGuard } from './dom';
import { evaluateYouTubeNavigation } from './routes';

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
  observer.observe(target, { childList: true, subtree: true });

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
    stopStorageSub();
    window.clearInterval(expiryTimer);
    if (scheduledDomPass !== null) {
      window.clearTimeout(scheduledDomPass);
    }
  };
}
