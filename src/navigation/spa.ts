/**
 * Watches YouTube SPA navigation transitions (custom YouTube events, History
 * popstate/hashchange, and capturing anchor clicks) without polling.
 */
export function createSpaNavigationWatcher(
  onNavigate: (url: URL) => void,
): () => void {
  const emitCurrent = (): void => {
    try {
      onNavigate(new URL(window.location.href));
    } catch {
      // Ignore invalid URL states
    }
  };

  const handleAnchorClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || event.button !== 0) {
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    const anchor = target.closest('a[href]');
    if (!anchor) {
      return;
    }
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) {
      return;
    }
    try {
      const targetUrl = new URL(href, window.location.href);
      onNavigate(targetUrl);
    } catch {
      // Ignore malformed hrefs
    }
  };

  window.addEventListener('yt-navigate-start', emitCurrent);
  window.addEventListener('yt-navigate-finish', emitCurrent);
  window.addEventListener('yt-page-data-updated', emitCurrent);
  window.addEventListener('popstate', emitCurrent);
  window.addEventListener('hashchange', emitCurrent);
  document.addEventListener('click', handleAnchorClick, true);

  return () => {
    window.removeEventListener('yt-navigate-start', emitCurrent);
    window.removeEventListener('yt-navigate-finish', emitCurrent);
    window.removeEventListener('yt-page-data-updated', emitCurrent);
    window.removeEventListener('popstate', emitCurrent);
    window.removeEventListener('hashchange', emitCurrent);
    document.removeEventListener('click', handleAnchorClick, true);
  };
}
