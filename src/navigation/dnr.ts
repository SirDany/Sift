import { browser, type Browser } from 'wxt/browser';
import type { DnrRuleSpec, EffectiveState } from '../core/types';
import { getAllSiteModules } from '../modules/registry';

export const SIFT_DNR_RULE_ID_MIN = 1000;
export const SIFT_DNR_RULE_ID_MAX = 9999;

export function compileDnrRules(
  effective: EffectiveState,
): Browser.declarativeNetRequest.Rule[] {
  const specs: DnrRuleSpec[] = [];
  for (const mod of getAllSiteModules()) {
    specs.push(...mod.buildDnrRules(effective));
  }

  return specs.map((spec) => {
    const redirect: Browser.declarativeNetRequest.Redirect = spec.extensionPath
      ? { extensionPath: spec.extensionPath }
      : { url: spec.redirectUrl };

    return {
      id: spec.id,
      priority: spec.priority,
      action: {
        type: 'redirect' as Browser.declarativeNetRequest.RuleActionType,
        redirect,
      },
      condition: {
        regexFilter: spec.regexFilter,
        resourceTypes: [
          'main_frame' as Browser.declarativeNetRequest.ResourceType,
        ],
      },
    };
  });
}

export async function syncDnrRules(effective: EffectiveState): Promise<void> {
  const dnr = browser.declarativeNetRequest;
  if (!dnr?.updateDynamicRules || !dnr.getDynamicRules) {
    return;
  }

  try {
    const existing = await dnr.getDynamicRules();
    const removeRuleIds = existing
      .map((rule) => rule.id)
      .filter((id) => id >= SIFT_DNR_RULE_ID_MIN && id <= SIFT_DNR_RULE_ID_MAX);

    const addRules = compileDnrRules(effective);
    await dnr.updateDynamicRules({
      removeRuleIds,
      addRules,
    });
  } catch (err) {
    console.warn('[Sift] Failed to sync declarativeNetRequest rules:', err);
  }
}
