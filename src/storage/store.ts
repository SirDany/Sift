import { browser } from 'wxt/browser';
import { normalizeConfig } from '../core/config';
import { createDefaultPersistedState } from '../core/defaults';
import type { SiftConfig, SiftPersistedState, UnlockState } from '../core/types';
import { normalizeUnlockState } from '../core/unlock';

export const STORAGE_KEYS = {
  config: 'sift:config',
  unlockState: 'sift:unlockState',
} as const;

export interface StorageAdapter {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

function getDefaultAdapter(): StorageAdapter {
  return {
    async get(keys: string[]) {
      return await browser.storage.local.get(keys);
    },
    async set(items: Record<string, unknown>) {
      await browser.storage.local.set(items);
    },
  };
}

export async function loadState(
  adapter: StorageAdapter = getDefaultAdapter(),
): Promise<SiftPersistedState> {
  try {
    const raw = await adapter.get([STORAGE_KEYS.config, STORAGE_KEYS.unlockState]);
    return {
      config: normalizeConfig(raw[STORAGE_KEYS.config]),
      unlockState: normalizeUnlockState(raw[STORAGE_KEYS.unlockState]),
    };
  } catch {
    return createDefaultPersistedState();
  }
}

export async function saveConfig(
  config: SiftConfig,
  adapter: StorageAdapter = getDefaultAdapter(),
): Promise<void> {
  await adapter.set({
    [STORAGE_KEYS.config]: normalizeConfig(config),
  });
}

export async function saveUnlockState(
  unlockState: UnlockState,
  adapter: StorageAdapter = getDefaultAdapter(),
): Promise<void> {
  await adapter.set({
    [STORAGE_KEYS.unlockState]: normalizeUnlockState(unlockState),
  });
}

export async function saveState(
  state: SiftPersistedState,
  adapter: StorageAdapter = getDefaultAdapter(),
): Promise<void> {
  await adapter.set({
    [STORAGE_KEYS.config]: normalizeConfig(state.config),
    [STORAGE_KEYS.unlockState]: normalizeUnlockState(state.unlockState),
  });
}

export function subscribeStateChanges(callback: () => void): () => void {
  const listener = (
    changes: Record<string, unknown>,
    areaName: string,
  ): void => {
    if (areaName !== 'local') {
      return;
    }
    if (
      STORAGE_KEYS.config in changes ||
      STORAGE_KEYS.unlockState in changes
    ) {
      callback();
    }
  };

  browser.storage.onChanged.addListener(listener);
  return () => {
    browser.storage.onChanged.removeListener(listener);
  };
}
