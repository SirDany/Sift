import { browser } from 'wxt/browser';
import { getBrowserCapabilities } from '../core/browser';
import {
  applyConfigPatch,
  doesConfigChangeRequireFriction,
} from '../core/config';
import { CONFIG_SCHEMA_VERSION } from '../core/defaults';
import type {
  RuntimeRequest,
  RuntimeResponse,
  StateSnapshot,
} from '../core/messages';
import { computeEffectiveState } from '../core/restrictions';
import type { SiftPersistedState } from '../core/types';
import {
  cancelChallenge,
  completeChallenge,
  reconcileUnlockState,
  relockAll,
  relockById,
  startChallenge,
} from '../core/unlock';
import { syncDnrRules } from '../navigation/dnr';
import {
  loadState,
  saveState,
  STORAGE_KEYS,
  subscribeStateChanges,
} from '../storage/store';

const UNLOCK_EXPIRY_ALARM = 'sift:unlock-expiry';

let queue: Promise<unknown> = Promise.resolve();

function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function scheduleExpiryAlarm(nextExpiryAt: number | null): Promise<void> {
  if (!browser.alarms) {
    return;
  }
  try {
    await browser.alarms.clear(UNLOCK_EXPIRY_ALARM);
    if (nextExpiryAt !== null) {
      const when = Math.max(Date.now() + 500, nextExpiryAt);
      await browser.alarms.create(UNLOCK_EXPIRY_ALARM, { when });
    }
  } catch (err) {
    console.warn('[Sift] Failed to update unlock expiry alarm:', err);
  }
}

function buildSnapshot(state: SiftPersistedState, now: number): StateSnapshot {
  return {
    config: state.config,
    unlockState: state.unlockState,
    effective: computeEffectiveState(state.config, state.unlockState, now),
    now,
  };
}

async function reconcileAndSync(): Promise<StateSnapshot> {
  const now = Date.now();
  const rawStorage = await browser.storage.local
    .get(STORAGE_KEYS.config)
    .catch(() => ({} as Record<string, unknown>));
  const rawConfig = rawStorage[STORAGE_KEYS.config] as
    | { schemaVersion?: unknown }
    | undefined;
  const loaded = await loadState();
  const reconciled = reconcileUnlockState(loaded, now);

  if (reconciled.changed || rawConfig?.schemaVersion !== CONFIG_SCHEMA_VERSION) {
    await saveState(reconciled.state);
  }

  const effective = computeEffectiveState(
    reconciled.state.config,
    reconciled.state.unlockState,
    now,
  );
  await syncDnrRules(effective);
  await scheduleExpiryAlarm(reconciled.nextExpiryAt);

  return {
    config: reconciled.state.config,
    unlockState: reconciled.state.unlockState,
    effective,
    now,
  };
}

async function handleMessage(message: RuntimeRequest): Promise<RuntimeResponse> {
  switch (message.type) {
    case 'GET_STATE': {
      const snapshot = await reconcileAndSync();
      return { ok: true, state: snapshot };
    }

    case 'APPLY_STRICT_CONFIG': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const nextConfig = applyConfigPatch(reconciled.state.config, message.patch);
      const friction = doesConfigChangeRequireFriction(
        reconciled.state.config,
        nextConfig,
      );

      if (friction.required) {
        if (reconciled.changed) {
          await saveState(reconciled.state);
        }
        return {
          ok: false,
          error: 'friction-required',
          reasons: friction.reasons,
        };
      }

      const nextState: SiftPersistedState = {
        config: nextConfig,
        unlockState: reconciled.state.unlockState,
      };
      await saveState(nextState);
      const snapshot = buildSnapshot(nextState, now);
      await syncDnrRules(snapshot.effective);
      await scheduleExpiryAlarm(reconciled.nextExpiryAt);
      return { ok: true, state: snapshot };
    }

    case 'START_CHALLENGE': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const started = startChallenge(reconciled.state, message.request, now);
      await saveState(started.state);
      const snapshot = buildSnapshot(started.state, now);
      return {
        ok: true,
        state: snapshot,
        challenge: started.challenge,
      };
    }

    case 'CANCEL_CHALLENGE': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const cancelled = cancelChallenge(reconciled.state);
      await saveState(cancelled);
      return { ok: true, state: buildSnapshot(cancelled, now) };
    }

    case 'COMPLETE_CHALLENGE': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const result = completeChallenge(reconciled.state, message.typedPhrase, now);

      if (!result.ok) {
        if (reconciled.changed) {
          await saveState(reconciled.state);
        }
        return {
          ok: false,
          error: result.error,
          remainingMs: result.remainingMs,
        };
      }

      await saveState(result.state);
      const finalReconcile = reconcileUnlockState(result.state, now);
      const snapshot = buildSnapshot(finalReconcile.state, now);
      await syncDnrRules(snapshot.effective);
      await scheduleExpiryAlarm(finalReconcile.nextExpiryAt);

      return {
        ok: true,
        state: snapshot,
        unlocked: result.unlocked,
      };
    }

    case 'RELOCK_ALL': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const locked = relockAll(reconciled.state);
      await saveState(locked);
      const snapshot = buildSnapshot(locked, now);
      await syncDnrRules(snapshot.effective);
      await scheduleExpiryAlarm(null);
      return { ok: true, state: snapshot };
    }

    case 'RELOCK_ONE': {
      const now = Date.now();
      const loaded = await loadState();
      const reconciled = reconcileUnlockState(loaded, now);
      const locked = relockById(reconciled.state, message.unlockId);
      const postReconcile = reconcileUnlockState(locked, now);
      await saveState(postReconcile.state);
      const snapshot = buildSnapshot(postReconcile.state, now);
      await syncDnrRules(snapshot.effective);
      await scheduleExpiryAlarm(postReconcile.nextExpiryAt);
      return { ok: true, state: snapshot };
    }

    case 'GET_BROWSER_INFO': {
      const browserInfo = await getBrowserCapabilities();
      return { ok: true, browserInfo };
    }

    case 'OPEN_OPTIONS': {
      await browser.runtime.openOptionsPage();
      return { ok: true };
    }

    case 'OPEN_ONBOARDING': {
      await openOnboardingTab();
      return { ok: true };
    }
  }
}

async function openOnboardingTab(): Promise<void> {
  try {
    const url = browser.runtime.getURL('/onboarding.html');
    await browser.tabs?.create?.({ url });
  } catch (err) {
    console.warn('[Sift] Failed to open onboarding tab:', err);
  }
}

async function handleFirstInstallOnboarding(): Promise<void> {
  try {
    const data = await browser.storage.local.get('sift:onboarded');
    if (data['sift:onboarded']) {
      return;
    }
    await browser.storage.local.set({ 'sift:onboarded': true });
    await openOnboardingTab();
  } catch (err) {
    console.warn('[Sift] Failed to check onboarding state:', err);
  }
}

export default defineBackground(() => {
  void serialized(() => reconcileAndSync());

  subscribeStateChanges(() => {
    void serialized(() => reconcileAndSync());
  });

  browser.runtime.onInstalled.addListener((details) => {
    void serialized(() => reconcileAndSync());
    if (details.reason === 'install') {
      void handleFirstInstallOnboarding();
    }
  });

  browser.runtime.onStartup.addListener(() => {
    void serialized(() => reconcileAndSync());
  });

  browser.alarms?.onAlarm.addListener((alarm) => {
    if (alarm.name === UNLOCK_EXPIRY_ALARM) {
      void serialized(() => reconcileAndSync());
    }
  });

  browser.runtime.onMessage.addListener((rawMessage, _sender, sendResponse) => {
    const message = rawMessage as RuntimeRequest | undefined;
    if (!message || typeof message.type !== 'string') {
      return false;
    }

    void serialized(() => handleMessage(message))
      .then((response) => sendResponse(response))
      .catch((error: unknown) => {
        const reason = error instanceof Error ? error.message : 'Unexpected error';
        sendResponse({ ok: false, error: reason } satisfies RuntimeResponse);
      });

    return true;
  });
});
