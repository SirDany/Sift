import { browser } from 'wxt/browser';
import type {
  ActiveTemporaryUnlock,
  BrowserCapabilities,
  EffectiveState,
  PartialConfigPatch,
  PendingChallenge,
  SiftConfig,
  UnlockState,
} from './types';
import type { StartChallengeRequest } from './unlock';

export interface StateSnapshot {
  config: SiftConfig;
  unlockState: UnlockState;
  effective: EffectiveState;
  now: number;
}

export type RuntimeRequest =
  | { type: 'GET_STATE' }
  | { type: 'APPLY_STRICT_CONFIG'; patch: PartialConfigPatch }
  | { type: 'START_CHALLENGE'; request: StartChallengeRequest }
  | { type: 'CANCEL_CHALLENGE' }
  | { type: 'COMPLETE_CHALLENGE'; typedPhrase: string }
  | { type: 'RELOCK_ALL' }
  | { type: 'RELOCK_ONE'; unlockId: string }
  | { type: 'GET_BROWSER_INFO' }
  | { type: 'OPEN_OPTIONS' }
  | { type: 'OPEN_ONBOARDING' };

export type RuntimeResponse =
  | { ok: true; state: StateSnapshot }
  | { ok: true; state: StateSnapshot; challenge: PendingChallenge }
  | { ok: true; state: StateSnapshot; unlocked?: ActiveTemporaryUnlock }
  | { ok: true; browserInfo: BrowserCapabilities }
  | { ok: true }
  | {
      ok: false;
      error: string;
      remainingMs?: number;
      reasons?: string[];
    };

export async function sendRuntimeMessage<T extends RuntimeResponse = RuntimeResponse>(
  message: RuntimeRequest,
): Promise<T> {
  return (await browser.runtime.sendMessage(message)) as T;
}
