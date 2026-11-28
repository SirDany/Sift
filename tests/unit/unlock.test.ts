import { describe, expect, it } from 'vitest';
import { createDefaultPersistedState } from '@/core/defaults';
import { YOUTUBE_RESTRICTION_KEYS } from '@/core/restrictions';
import {
  cancelChallenge,
  completeChallenge,
  getChallengeStatus,
  reconcileUnlockState,
  relockAll,
  relockById,
  startChallenge,
} from '@/core/unlock';

describe('unlock mechanism and expiration', () => {
  const t0 = 1_700_000_000_000;

  it('enforces countdown duration and confirmation phrase before unlocking', () => {
    const initial = createDefaultPersistedState();
    const { state: withChallenge, challenge } = startChallenge(
      initial,
      {
        purpose: 'temporary-unlock',
        targetRestrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockShorts],
        summary: 'Unlock Shorts',
      },
      t0,
      () => 0.1,
    );

    expect(challenge.readyAt).toBe(t0 + 60_000);
    expect(getChallengeStatus(withChallenge.unlockState.pendingChallenge, t0 + 30_000).status).toBe(
      'counting',
    );

    // Rejects early completion even with correct phrase
    const tooEarly = completeChallenge(
      withChallenge,
      challenge.confirmationPhrase,
      t0 + 59_999,
    );
    expect(tooEarly.ok).toBe(false);
    if (!tooEarly.ok) {
      expect(tooEarly.error).toBe('countdown-active');
    }

    // Rejects wrong phrase after countdown
    const wrongPhrase = completeChallenge(
      withChallenge,
      'wrong phrase here',
      t0 + 60_000,
    );
    expect(wrongPhrase.ok).toBe(false);
    if (!wrongPhrase.ok) {
      expect(wrongPhrase.error).toBe('phrase-mismatch');
    }

    // Accepts case-insensitive, whitespace-normalized exact phrase after countdown
    const messyPhrase = `  ${challenge.confirmationPhrase.toUpperCase().replace(/ /g, '   ')}  `;
    const completed = completeChallenge(withChallenge, messyPhrase, t0 + 61_000);
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.state.unlockState.pendingChallenge).toBeNull();
      expect(completed.unlocked).toBeDefined();
      expect(completed.unlocked?.expiresAt).toBe(t0 + 61_000 + 15 * 60_000);
      expect(completed.unlocked?.restrictionIds).toEqual([
        YOUTUBE_RESTRICTION_KEYS.blockShorts,
      ]);
    }
  });

  it('expires unanswered challenges after the grace window', () => {
    const initial = createDefaultPersistedState();
    const { state, challenge } = startChallenge(
      initial,
      { purpose: 'temporary-unlock', summary: 'Unlock' },
      t0,
    );
    const expired = completeChallenge(
      state,
      challenge.confirmationPhrase,
      challenge.expiresAt + 1,
    );
    expect(expired.ok).toBe(false);
    if (!expired.ok) {
      expect(expired.error).toBe('challenge-expired');
    }
  });

  it('applies config and unlock-setting changes only after challenge completion', () => {
    const initial = createDefaultPersistedState();
    const { state: challenged, challenge } = startChallenge(
      initial,
      {
        purpose: 'modify-unlock-settings',
        summary: 'Change unlock settings',
        pendingConfigPatch: {
          unlock: { countdownSeconds: 90, temporaryUnlockMinutes: 10 },
        },
      },
      t0,
    );

    // Config unchanged while challenge is pending
    expect(challenged.config.unlock.countdownSeconds).toBe(60);

    const completed = completeChallenge(
      challenged,
      challenge.confirmationPhrase,
      t0 + 60_000,
    );
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.state.config.unlock.countdownSeconds).toBe(90);
      expect(completed.state.config.unlock.temporaryUnlockMinutes).toBe(10);
      expect(completed.unlocked).toBeUndefined();
    }
  });

  it('reconciles expired unlocks on browser restart and supports instant re-lock', () => {
    const initial = createDefaultPersistedState();
    const stateWithTwoUnlocks = {
      ...initial,
      unlockState: {
        pendingChallenge: null,
        activeUnlocks: [
          {
            id: 'expired',
            restrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockShorts],
            startedAt: t0 - 20 * 60_000,
            expiresAt: t0 - 5 * 60_000,
          },
          {
            id: 'active',
            restrictionIds: [YOUTUBE_RESTRICTION_KEYS.blockPlayables],
            startedAt: t0 - 60_000,
            expiresAt: t0 + 14 * 60_000,
          },
        ],
      },
    };

    const reconciled = reconcileUnlockState(stateWithTwoUnlocks, t0);
    expect(reconciled.changed).toBe(true);
    expect(reconciled.state.unlockState.activeUnlocks).toHaveLength(1);
    expect(reconciled.state.unlockState.activeUnlocks[0]?.id).toBe('active');
    expect(reconciled.nextExpiryAt).toBe(t0 + 14 * 60_000);

    const oneRelocked = relockById(reconciled.state, 'active');
    expect(oneRelocked.unlockState.activeUnlocks).toHaveLength(0);

    const cancelled = cancelChallenge(
      startChallenge(initial, { purpose: 'temporary-unlock', summary: 'Test' }, t0).state,
    );
    expect(cancelled.unlockState.pendingChallenge).toBeNull();
    expect(relockAll(stateWithTwoUnlocks).unlockState.activeUnlocks).toHaveLength(0);
  });
});
