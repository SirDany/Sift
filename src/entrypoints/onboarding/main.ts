import {
  getBrowserCapabilities,
  requestYouTubeHostPermissions,
} from '../../core/browser';
import { sendRuntimeMessage } from '../../core/messages';
import { mountMascot } from '../../ui/mascot';

async function checkPermissions(): Promise<void> {
  const warning = document.getElementById('perm-warning');
  if (!warning) {
    return;
  }
  const caps = await getBrowserCapabilities();
  warning.classList.toggle('hidden', caps.hasYouTubeHostPermission);
}

function init(): void {
  mountMascot(document.getElementById('onboarding-mascot'), 'curious', {
    size: 160,
    label: 'Sift forest spirit nibbling a distraction card',
  });
  mountMascot(document.getElementById('pillar-munch-mascot'), 'munching', {
    size: 58,
  });
  mountMascot(document.getElementById('pillar-snuffle-mascot'), 'snuffling', {
    size: 58,
  });
  mountMascot(document.getElementById('pillar-wait-mascot'), 'waiting', {
    size: 58,
  });

  document.getElementById('open-settings-btn')?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'OPEN_OPTIONS' });
  });

  document.getElementById('grant-yt-perms')?.addEventListener('click', () => {
    void requestYouTubeHostPermissions().then(() => checkPermissions());
  });

  void checkPermissions();
}

init();
