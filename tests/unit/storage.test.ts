import { describe, expect, it } from 'vitest';
import { applyConfigPatch } from '@/core/config';
import { createDefaultPersistedState } from '@/core/defaults';
import { YOUTUBE_RESTRICTION_KEYS } from '@/core/restrictions';
import { startChallenge } from '@/core/unlock';
import { loadState, saveState, type StorageAdapter } from '@/storage/store';

function createMemoryAdapter(initial: Record<string, unknown> = {}): StorageAdapter {
  const store: Record<string, unknown> = { ...initial };
  return {
    async get(keys: string[]) {
      const out: Record<string, unknown> = {};
      for (const k of keys) {
        if (k in store) {
          out[k] = structuredClone(store[k]);
        }
      }
      return out;
    },
    async set(items: Record<string, unknown>) {
      for (const [k, v] of Object.entries(items)) {
        store[k] = structuredClone(v);
      }
    },
  };
}

describe('configuration and unlock persistence', () => {
  it('loads defaults when storage is empty and persists round-trip changes', async () => {
    const adapter = createMemoryAdapter();
    const initial = await loadState(adapter);
    expect(initial).toEqual(createDefaultPersistedState());

    const updatedConfig = applyConfigPatch(initial.config, {
      sites: { youtube: { hideComments: true } },
    });
    const challenged = startChallenge(
      { config: updatedConfig, unlockState: initial.unlockState },
      {
        purpose: 'temporary-unlock',
        targetRestrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockShorts],
        summary: 'Unlock Shorts',
      },
      1_700_000_000_000,
    );

    await saveState(challenged.state, adapter);

    const reloaded = await loadState(adapter);
    expect(reloaded.config.sites.youtube.hideComments).toBe(true);
    expect(reloaded.unlockState.pendingChallenge?.id).toBe(challenged.challenge.id);
    expect(reloaded.unlockState.pendingChallenge?.readyAt).toBe(
      challenged.challenge.readyAt,
    );
  });

  it('recovers gracefully from corrupted storage entries', async () => {
    const adapter = createMemoryAdapter({
      'sift:config': 'corrupted',
      'sift:unlockState': 42,
    });
    const state = await loadState(adapter);
    expect(state).toEqual(createDefaultPersistedState());
  });
});
