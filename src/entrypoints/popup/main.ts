import { sendRuntimeMessage, type StateSnapshot } from '../../core/messages';
import {
  countActiveRestrictions,
  RESTRICTION_LABELS,
} from '../../core/restrictions';
import { getChallengeStatus } from '../../core/unlock';
import { type MascotPose, mountMascot } from '../../ui/mascot';

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}m ${secs.toString().padStart(2, '0')}s` : `${secs}s`;
}

let latestSnapshot: StateSnapshot | null = null;

function render(): void {
  if (!latestSnapshot) {
    return;
  }
  const now = Date.now();
  const { config, unlockState, effective } = latestSnapshot;
  const counts = countActiveRestrictions(config, effective);

  const badge = document.getElementById('status-badge');
  const countEl = document.getElementById('restriction-count');
  const unlockBox = document.getElementById('unlock-status');
  const challengeBox = document.getElementById('challenge-status');
  const relockBtn = document.getElementById('relock-btn');
  const mascotEl = document.getElementById('popup-mascot');
  const captionEl = document.getElementById('popup-caption');

  const activeUnlocks = effective.activeUnlocks.filter((u) => u.expiresAt > now);
  const challengeStatus = getChallengeStatus(unlockState.pendingChallenge, now);

  let pose: MascotPose = 'munching';
  let caption = 'Happily munching YouTube clutter.';

  if (challengeStatus.status === 'counting' || challengeStatus.status === 'ready') {
    pose = 'waiting';
    caption =
      challengeStatus.status === 'counting'
        ? 'Waiting out the unlock countdown…'
        : 'Confirmation phrase waiting in Settings.';
  } else if (!config.masterEnabled) {
    pose = 'hungry';
    caption = 'Master protection paused—wants clutter back.';
  } else if (activeUnlocks.length > 0) {
    pose = 'hungry';
    caption = 'Stomach rumbling while restrictions are unlocked.';
  }

  mountMascot(mascotEl, pose, { size: 88, label: caption });
  if (captionEl) {
    captionEl.textContent = caption;
  }

  if (badge) {
    if (!config.masterEnabled) {
      badge.textContent = 'Master Paused';
      badge.className = 'badge badge-paused';
    } else if (effective.activeUnlocks.length > 0) {
      badge.textContent = 'Temporary Unlock';
      badge.className = 'badge badge-unlocked';
    } else {
      badge.textContent = 'Active';
      badge.className = 'badge badge-active';
    }
  }

  if (countEl) {
    countEl.textContent = `${counts.active} / ${counts.configured} active`;
  }

  if (unlockBox && relockBtn) {
    if (activeUnlocks.length > 0) {
      const lines = activeUnlocks.map((u) => {
        const names = u.restrictionIds
          .map((id) => RESTRICTION_LABELS[id] ?? id)
          .join(', ');
        return `${names}: ${formatRemaining(u.expiresAt - now)} left`;
      });
      unlockBox.textContent = lines.join(' · ');
      unlockBox.classList.remove('hidden');
      relockBtn.classList.remove('hidden');
    } else {
      unlockBox.classList.add('hidden');
      relockBtn.classList.add('hidden');
    }
  }

  if (challengeBox) {
    if (challengeStatus.status === 'counting') {
      challengeBox.textContent = `Unlock countdown in progress: ${formatRemaining(
        challengeStatus.remainingMs,
      )}`;
      challengeBox.classList.remove('hidden');
    } else if (challengeStatus.status === 'ready') {
      challengeBox.textContent = 'Confirmation ready in Settings.';
      challengeBox.classList.remove('hidden');
    } else {
      challengeBox.classList.add('hidden');
    }
  }
}

async function refresh(): Promise<void> {
  const res = await sendRuntimeMessage({ type: 'GET_STATE' });
  if (res.ok && 'state' in res) {
    latestSnapshot = res.state;
    render();
  }
}

function init(): void {
  const openBtn = document.getElementById('open-settings');
  const relockBtn = document.getElementById('relock-btn');

  openBtn?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'OPEN_OPTIONS' }).then(() => window.close());
  });

  relockBtn?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'RELOCK_ALL' }).then((res) => {
      if (res.ok && 'state' in res) {
        latestSnapshot = res.state;
        render();
      }
    });
  });

  void refresh();
  window.setInterval(() => {
    if (!latestSnapshot) {
      return;
    }
    const now = Date.now();
    const hasExpiredUnlock = latestSnapshot.effective.activeUnlocks.some(
      (u) => u.expiresAt <= now,
    );
    if (hasExpiredUnlock) {
      void refresh();
    } else {
      render();
    }
  }, 1000);
}

init();
