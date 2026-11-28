import type { EffectiveState, NavigationDecision } from '../core/types';
import { findModuleForUrl } from '../modules/registry';

export function evaluateUrl(
  urlInput: string | URL,
  effective: EffectiveState,
): NavigationDecision {
  let url: URL;
  try {
    url = typeof urlInput === 'string' ? new URL(urlInput) : urlInput;
  } catch {
    return { action: 'allow' };
  }

  const mod = findModuleForUrl(url);
  if (!mod) {
    return { action: 'allow' };
  }
  return mod.evaluateNavigation(url, effective);
}
