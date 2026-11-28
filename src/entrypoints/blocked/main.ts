import { sendRuntimeMessage } from '../../core/messages';
import { RESTRICTION_LABELS } from '../../core/restrictions';
import { mountMascot } from '../../ui/mascot';

const REASON_COPY: Record<string, { title: string; body: string }> = {
  shorts: {
    title: 'YouTube Shorts was devoured',
    body: 'The Sift spirit gobbled up this Shorts feed before passive scrolling could start. Head back to Subscriptions or Search for intentional viewing.',
  },
  playables: {
    title: 'YouTube Playables was devoured',
    body: 'Playables mini-games were eaten by your Sift spirit according to your current configuration.',
  },
  explore: {
    title: 'Trending and Explore were devoured',
    body: 'General discovery feeds were snacks for the spirit. You can still search for topics or browse your subscriptions.',
  },
  discovery: {
    title: 'This discovery route was devoured',
    body: 'This destination matched one of your blocked YouTube discovery paths in Sift.',
  },
};

function init(): void {
  mountMascot(document.getElementById('blocked-mascot'), 'feasting', {
    size: 132,
    label: 'Sift forest spirit gleefully eating blocked distraction tiles',
  });

  const params = new URLSearchParams(window.location.search);
  const reason = params.get('reason') ?? '';
  const restriction = params.get('restriction') ?? '';
  const moduleId = params.get('module') ?? 'youtube';

  const copy = REASON_COPY[reason];
  const heading = document.getElementById('heading');
  const message = document.getElementById('message');
  const moduleName = document.getElementById('module-name');
  const restrictionLabel = document.getElementById('restriction-label');
  const settingsBtn = document.getElementById('open-settings');

  if (copy && heading && message) {
    heading.textContent = copy.title;
    message.textContent = copy.body;
  }

  if (moduleName) {
    moduleName.textContent = moduleId === 'youtube' ? 'YouTube' : moduleId;
  }

  if (restrictionLabel) {
    restrictionLabel.textContent =
      RESTRICTION_LABELS[restriction] ?? (restriction || 'Navigation restriction');
  }

  settingsBtn?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'OPEN_OPTIONS' });
  });
}

init();
