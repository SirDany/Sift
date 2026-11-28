import { applyConfigPatch } from './config';
import { CHALLENGE_GRACE_MS, MAX_UNLOCK_MINUTES } from './defaults';
import type {
  ActiveTemporaryUnlock,
  ChallengePurpose,
  PartialConfigPatch,
  PendingChallenge,
  RestrictionId,
  SiftPersistedState,
  UnlockState,
} from './types';

const PHRASE_SLOT_A = [
  'steady',
  'calm',
  'clear',
  'deliberate',
  'mindful',
  'quiet',
  'patient',
  'focused',
];

const PHRASE_SLOT_B = [
  'choice',
  'pause',
  'step',
  'breathe',
  'return',
  'intent',
  'select',
  'moment',
];

const PHRASE_SLOT_C = [
  'before',
  'beyond',
  'without',
  'within',
  'toward',
  'under',
  'after',
  'during',
];

const PHRASE_SLOT_D = [
  'scroll',
  'impulse',
  'drift',
  'noise',
  'habit',
  'river',
  'anchor',
  'signal',
];

function pickWord(list: readonly string[], randomFn: () => number): string {
  const index = Math.min(list.length - 1, Math.max(0, Math.floor(randomFn() * list.length)));
  return list[index] ?? list[0] ?? 'intent';
}

export function generateConfirmationPhrase(randomFn: () => number = Math.random): string {
  return [
    pickWord(PHRASE_SLOT_A, randomFn),
    pickWord(PHRASE_SLOT_B, randomFn),
    pickWord(PHRASE_SLOT_C, randomFn),
    pickWord(PHRASE_SLOT_D, randomFn),
  ].join(' ');
}

export function normalizePhrase(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

function createId(prefix: string, now: number, randomFn: () => number): string {
  const rand = Math.floor(randomFn() * 1_000_000)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}_${now.toString(36)}_${rand}`;
}

export interface StartChallengeRequest {
  purpose: ChallengePurpose;
  summary: string;
  targetRestrictionIds?: RestrictionId[];
  pendingConfigPatch?: PartialConfigPatch;
}

export function startChallenge(
  state: SiftPersistedState,
  request: StartChallengeRequest,
  now: number,
  randomFn: () => number = Math.random,
): { state: SiftPersistedState; challenge: PendingChallenge } {
  const countdownMs = state.config.unlock.countdownSeconds * 1000;
  const readyAt = now + countdownMs;
  const challenge: PendingChallenge = {
    id: createId('chg', now, randomFn),
    purpose: request.purpose,
    requestedAt: now,
    readyAt,
    expiresAt: readyAt + CHALLENGE_GRACE_MS,
    confirmationPhrase: generateConfirmationPhrase(randomFn),
    phraseRequired: state.config.unlock.requireConfirmation,
    targetRestrictionIds: request.targetRestrictionIds
      ? [...request.targetRestrictionIds]
      : undefined,
    pendingConfigPatch: request.pendingConfigPatch,
    summary: request.summary,
  };

  return {
    state: {
      ...state,
      unlockState: {
        ...state.unlockState,
        pendingChallenge: challenge,
      },
    },
    challenge,
  };
}

export function cancelChallenge(state: SiftPersistedState): SiftPersistedState {
  if (!state.unlockState.pendingChallenge) {
    return state;
  }
  return {
    ...state,
    unlockState: {
      ...state.unlockState,
      pendingChallenge: null,
    },
  };
}

export function getChallengeStatus(
  challenge: PendingChallenge | null,
  now: number,
): {
  status: 'none' | 'counting' | 'ready' | 'expired';
  remainingMs: number;
  graceRemainingMs: number;
} {
  if (!challenge) {
    return { status: 'none', remainingMs: 0, graceRemainingMs: 0 };
  }
  if (now >= challenge.expiresAt) {
    return { status: 'expired', remainingMs: 0, graceRemainingMs: 0 };
  }
  if (now < challenge.readyAt) {
    return {
      status: 'counting',
      remainingMs: challenge.readyAt - now,
      graceRemainingMs: challenge.expiresAt - challenge.readyAt,
    };
  }
  return {
    status: 'ready',
    remainingMs: 0,
    graceRemainingMs: challenge.expiresAt - now,
  };
}

export type CompleteChallengeResult =
  | {
      ok: true;
      state: SiftPersistedState;
      unlocked?: ActiveTemporaryUnlock;
    }
  | {
      ok: false;
      error:
        | 'no-challenge'
        | 'countdown-active'
        | 'challenge-expired'
        | 'phrase-mismatch';
      remainingMs?: number;
    };

export function completeChallenge(
  state: SiftPersistedState,
  typedPhrase: string,
  now: number,
  randomFn: () => number = Math.random,
): CompleteChallengeResult {
  const challenge = state.unlockState.pendingChallenge;
  const status = getChallengeStatus(challenge, now);

  if (status.status === 'none' || !challenge) {
    return { ok: false, error: 'no-challenge' };
  }
  if (status.status === 'expired') {
    return { ok: false, error: 'challenge-expired' };
  }
  if (status.status === 'counting') {
    return {
      ok: false,
      error: 'countdown-active',
      remainingMs: status.remainingMs,
    };
  }

  if (challenge.phraseRequired) {
    const expected = normalizePhrase(challenge.confirmationPhrase);
    const actual = normalizePhrase(typedPhrase);
    if (!actual || actual !== expected) {
      return { ok: false, error: 'phrase-mismatch' };
    }
  }

  if (challenge.purpose === 'temporary-unlock') {
    const targets =
      challenge.targetRestrictionIds && challenge.targetRestrictionIds.length > 0
        ? challenge.targetRestrictionIds
        : ['*'];
    const durationMs = state.config.unlock.temporaryUnlockMinutes * 60 * 1000;
    const unlocked: ActiveTemporaryUnlock = {
      id: createId('unl', now, randomFn),
      restrictionIds: [...targets],
      startedAt: now,
      expiresAt: now + durationMs,
    };

    const nextActive = [
      ...state.unlockState.activeUnlocks.filter((entry) => entry.expiresAt > now),
      unlocked,
    ];

    return {
      ok: true,
      unlocked,
      state: {
        ...state,
        unlockState: {
          pendingChallenge: null,
          activeUnlocks: nextActive,
        },
      },
    };
  }

  const nextConfig = challenge.pendingConfigPatch
    ? applyConfigPatch(state.config, challenge.pendingConfigPatch)
    : state.config;

  return {
    ok: true,
    state: {
      config: nextConfig,
      unlockState: {
        ...state.unlockState,
        pendingChallenge: null,
      },
    },
  };
}

export function relockAll(state: SiftPersistedState): SiftPersistedState {
  if (state.unlockState.activeUnlocks.length === 0) {
    return state;
  }
  return {
    ...state,
    unlockState: {
      ...state.unlockState,
      activeUnlocks: [],
    },
  };
}

export function relockById(state: SiftPersistedState, unlockId: string): SiftPersistedState {
  const filtered = state.unlockState.activeUnlocks.filter((item) => item.id !== unlockId);
  if (filtered.length === state.unlockState.activeUnlocks.length) {
    return state;
  }
  return {
    ...state,
    unlockState: {
      ...state.unlockState,
      activeUnlocks: filtered,
    },
  };
}

export function normalizeUnlockState(raw: unknown): UnlockState {
  if (typeof raw !== 'object' || raw === null) {
    return { pendingChallenge: null, activeUnlocks: [] };
  }
  const src = raw as Partial<UnlockState>;
  const pending =
    src.pendingChallenge &&
    typeof src.pendingChallenge === 'object' &&
    typeof src.pendingChallenge.id === 'string' &&
    typeof src.pendingChallenge.readyAt === 'number' &&
    typeof src.pendingChallenge.expiresAt === 'number' &&
    typeof src.pendingChallenge.confirmationPhrase === 'string'
      ? src.pendingChallenge
      : null;

  const activeUnlocks: ActiveTemporaryUnlock[] = Array.isArray(src.activeUnlocks)
    ? src.activeUnlocks.filter(
        (entry): entry is ActiveTemporaryUnlock =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof entry.id === 'string' &&
          Array.isArray(entry.restrictionIds) &&
          typeof entry.startedAt === 'number' &&
          typeof entry.expiresAt === 'number',
      )
    : [];

  return {
    pendingChallenge: pending,
    activeUnlocks,
  };
}

/**
 * Cleans up expired challenges and expired/tampered temporary unlocks on startup,
 * alarm wakeups, and state reads so browser restarts never leave restrictions disabled.
 */
export function reconcileUnlockState(
  state: SiftPersistedState,
  now: number,
): { state: SiftPersistedState; changed: boolean; nextExpiryAt: number | null } {
  let changed = false;
  const maxDurationMs = MAX_UNLOCK_MINUTES * 60 * 1000;

  let pendingChallenge = state.unlockState.pendingChallenge;
  if (pendingChallenge && now >= pendingChallenge.expiresAt) {
    pendingChallenge = null;
    changed = true;
  }

  const validUnlocks: ActiveTemporaryUnlock[] = [];
  for (const entry of state.unlockState.activeUnlocks) {
    if (entry.expiresAt <= now || entry.startedAt > now + 60_000) {
      changed = true;
      continue;
    }
    const maxAllowedExpiry = entry.startedAt + maxDurationMs;
    if (entry.expiresAt > maxAllowedExpiry) {
      validUnlocks.push({ ...entry, expiresAt: maxAllowedExpiry });
      changed = true;
    } else {
      validUnlocks.push(entry);
    }
  }

  if (validUnlocks.length !== state.unlockState.activeUnlocks.length) {
    changed = true;
  }

  let nextExpiryAt: number | null = null;
  for (const entry of validUnlocks) {
    if (nextExpiryAt === null || entry.expiresAt < nextExpiryAt) {
      nextExpiryAt = entry.expiresAt;
    }
  }

  if (!changed) {
    return { state, changed: false, nextExpiryAt };
  }

  return {
    state: {
      ...state,
      unlockState: {
        pendingChallenge,
        activeUnlocks: validUnlocks,
      },
    },
    changed: true,
    nextExpiryAt,
  };
}
