import { browser } from 'wxt/browser';
import type { BrowserCapabilities } from './types';

export const YOUTUBE_HOST_PATTERNS = [
  '*://youtube.com/*',
  '*://www.youtube.com/*',
  '*://m.youtube.com/*',
];

export async function getBrowserCapabilities(): Promise<BrowserCapabilities> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const lowerUa = ua.toLowerCase();
  const browserFamily: BrowserCapabilities['browserFamily'] = lowerUa.includes('firefox')
    ? 'firefox'
    : lowerUa.includes('chrome') || lowerUa.includes('edg') || lowerUa.includes('chromium')
      ? 'chromium'
      : 'unknown';

  const manifest = browser.runtime?.getManifest?.();
  const manifestVersion = manifest?.manifest_version ?? 3;

  let hasYouTubeHostPermission = true;
  try {
    if (browser.permissions?.contains) {
      hasYouTubeHostPermission = await browser.permissions.contains({
        origins: YOUTUBE_HOST_PATTERNS,
      });
    }
  } catch {
    hasYouTubeHostPermission = true;
  }

  return {
    browserFamily,
    manifestVersion,
    hasDeclarativeNetRequest: Boolean(browser.declarativeNetRequest?.updateDynamicRules),
    hasAlarms: Boolean(browser.alarms?.create),
    hasStorage: Boolean(browser.storage?.local),
    hasYouTubeHostPermission,
    userAgent: ua,
  };
}

export async function requestYouTubeHostPermissions(): Promise<boolean> {
  try {
    if (!browser.permissions?.request) {
      return false;
    }
    return await browser.permissions.request({
      origins: YOUTUBE_HOST_PATTERNS,
    });
  } catch {
    return false;
  }
}
