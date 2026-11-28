import { requestYouTubeHostPermissions } from '../../core/browser';
import {
  applyConfigPatch,
  doesConfigChangeRequireFriction,
  sanitizeDiscoveryPath,
} from '../../core/config';
import {
  MAX_COUNTDOWN_SECONDS,
  MAX_UNLOCK_MINUTES,
  MIN_COUNTDOWN_SECONDS,
  MIN_UNLOCK_MINUTES,
} from '../../core/defaults';
import { sendRuntimeMessage, type StateSnapshot } from '../../core/messages';
import {
  countActiveRestrictions,
  RESTRICTION_LABELS,
} from '../../core/restrictions';
import type {
  BrowserCapabilities,
  PartialConfigPatch,
  RelatedVideosMode,
  RestrictionSettingMeta,
  YouTubeSiteConfig,
} from '../../core/types';
import { getChallengeStatus } from '../../core/unlock';
import { getAllSiteModules } from '../../modules/registry';
import { subscribeStateChanges } from '../../storage/store';
import { type MascotPose, mountMascot } from '../../ui/mascot';

let snapshot: StateSnapshot | null = null;
let browserInfo: BrowserCapabilities | null = null;
let toastTimer: number | null = null;

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}m ${secs.toString().padStart(2, '0')}s` : `${secs}s`;
}

function showToast(message: string): void {
  const el = document.getElementById('toast');
  if (!el) {
    return;
  }
  el.textContent = message;
  el.classList.remove('hidden');
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    el.classList.add('hidden');
  }, 3500);
}

async function refreshState(): Promise<void> {
  const res = await sendRuntimeMessage({ type: 'GET_STATE' });
  if (res.ok && 'state' in res) {
    snapshot = res.state;
    renderAll();
  }
}

async function refreshBrowserInfo(): Promise<void> {
  const res = await sendRuntimeMessage({ type: 'GET_BROWSER_INFO' });
  if (res.ok && 'browserInfo' in res) {
    browserInfo = res.browserInfo;
    renderCompatCard();
  }
}

async function proposeConfigPatch(patch: PartialConfigPatch): Promise<void> {
  if (!snapshot) {
    return;
  }
  const candidate = applyConfigPatch(snapshot.config, patch);
  const friction = doesConfigChangeRequireFriction(snapshot.config, candidate);

  if (!friction.required) {
    const res = await sendRuntimeMessage({ type: 'APPLY_STRICT_CONFIG', patch });
    if (res.ok && 'state' in res) {
      snapshot = res.state;
      renderAll();
      showToast('Restriction updated immediately.');
    }
    return;
  }

  const purpose = friction.purpose ?? 'modify-config';
  const summary =
    purpose === 'modify-unlock-settings'
      ? 'Modify unlock countdown or confirmation settings'
      : friction.reasons.join('; ');

  const res = await sendRuntimeMessage({
    type: 'START_CHALLENGE',
    request: {
      purpose,
      summary,
      pendingConfigPatch: patch,
    },
  });

  if (res.ok && 'state' in res) {
    snapshot = res.state;
    renderAll();
    document.getElementById('challenge-banner')?.scrollIntoView({ behavior: 'smooth' });
  }
}

function renderHeaderAndStatus(): void {
  if (!snapshot) {
    return;
  }
  const { config, unlockState, effective } = snapshot;
  const counts = countActiveRestrictions(config, effective);

  const pill = document.getElementById('global-status-pill');
  const masterInput = document.getElementById('master-enabled') as HTMLInputElement | null;
  const statusState = document.getElementById('status-state');
  const statusRules = document.getElementById('status-rules');
  const statusUnlocks = document.getElementById('status-unlocks');
  const mascotEl = document.getElementById('options-mascot');
  const captionEl = document.getElementById('options-mascot-caption');

  const challengeStatus = getChallengeStatus(unlockState.pendingChallenge, Date.now());
  let pose: MascotPose = 'snuffling';
  let caption = 'Snuffling around your local YouTube rules';

  if (challengeStatus.status === 'counting' || challengeStatus.status === 'ready') {
    pose = 'waiting';
    caption = 'Waiting patiently while you decide…';
  } else if (!config.masterEnabled) {
    pose = 'hungry';
    caption = 'Master protection paused—hungry for feeds';
  } else if (effective.activeUnlocks.length > 0) {
    pose = 'hungry';
    caption = 'Stomach rumbling while temporary unlocks are active';
  }

  mountMascot(mascotEl, pose, { size: 68, label: caption });
  if (captionEl) {
    captionEl.textContent = caption;
  }

  if (masterInput) {
    masterInput.checked = config.masterEnabled;
  }

  if (pill) {
    if (!config.masterEnabled) {
      pill.textContent = 'Master Paused';
      pill.className = 'pill pill-warn';
    } else if (effective.activeUnlocks.length > 0) {
      pill.textContent = 'Temporary Unlock Active';
      pill.className = 'pill pill-warn';
    } else {
      pill.textContent = 'Protection Active';
      pill.className = 'pill pill-active';
    }
  }

  if (statusState) {
    statusState.textContent = !config.masterEnabled
      ? 'Paused by user'
      : effective.activeUnlocks.length > 0
        ? 'Partially unlocked (temporary)'
        : 'Enforcing restrictions';
  }

  if (statusRules) {
    statusRules.textContent = `${counts.active} active / ${counts.configured} configured`;
  }

  if (statusUnlocks) {
    statusUnlocks.textContent = String(effective.activeUnlocks.length);
  }
}

function renderCompatCard(): void {
  if (!browserInfo) {
    return;
  }
  const engine = document.getElementById('compat-engine');
  const dnr = document.getElementById('compat-dnr');
  const apis = document.getElementById('compat-apis');
  const perms = document.getElementById('compat-perms');
  const grantBtn = document.getElementById('grant-perms-btn');

  if (engine) {
    engine.textContent = `${browserInfo.browserFamily} (MV${browserInfo.manifestVersion})`;
  }
  if (dnr) {
    dnr.textContent = browserInfo.hasDeclarativeNetRequest ? 'Supported' : 'Fallback only';
  }
  if (apis) {
    apis.textContent =
      browserInfo.hasAlarms && browserInfo.hasStorage ? 'Available' : 'Limited';
  }
  if (perms) {
    perms.textContent = browserInfo.hasYouTubeHostPermission ? 'Granted' : 'Missing';
  }
  if (grantBtn) {
    grantBtn.classList.toggle('hidden', browserInfo.hasYouTubeHostPermission);
  }
}

function renderUnlockTargetOptions(): void {
  if (!snapshot) {
    return;
  }
  const select = document.getElementById('unlock-target-select') as HTMLSelectElement | null;
  if (!select) {
    return;
  }

  const prev = select.value;
  select.innerHTML = '';

  const allOpt = document.createElement('option');
  allOpt.value = '*';
  allOpt.textContent = 'All active restrictions';
  select.appendChild(allOpt);

  for (const [id, isActive] of Object.entries(snapshot.effective.restrictions)) {
    if (!isActive) {
      continue;
    }
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = RESTRICTION_LABELS[id] ?? id;
    select.appendChild(opt);
  }

  if (prev && Array.from(select.options).some((o) => o.value === prev)) {
    select.value = prev;
  }
}

function renderChallengeBanner(): void {
  if (!snapshot) {
    return;
  }
  const banner = document.getElementById('challenge-banner');
  const summaryEl = document.getElementById('challenge-summary');
  const countdownEl = document.getElementById('challenge-countdown');
  const phraseBox = document.getElementById('phrase-box');
  const phraseEl = document.getElementById('challenge-phrase');
  const inputEl = document.getElementById('challenge-input') as HTMLInputElement | null;
  const submitEl = document.getElementById('challenge-submit') as HTMLButtonElement | null;
  const instructionsEl = document.getElementById('challenge-instructions');

  const challenge = snapshot.unlockState.pendingChallenge;
  const now = Date.now();
  const status = getChallengeStatus(challenge, now);

  if (!banner || !challenge || status.status === 'none' || status.status === 'expired') {
    banner?.classList.add('hidden');
    return;
  }

  banner.classList.remove('hidden');

  mountMascot(
    document.getElementById('challenge-mascot'),
    status.status === 'counting' ? 'waiting' : 'curious',
    { size: 64 },
  );

  if (summaryEl) {
    summaryEl.textContent = challenge.summary;
  }

  if (phraseBox && phraseEl) {
    phraseBox.classList.toggle('hidden', !challenge.phraseRequired);
    phraseEl.textContent = challenge.confirmationPhrase;
  }

  if (status.status === 'counting') {
    const secsLeft = Math.ceil(status.remainingMs / 1000);
    if (countdownEl) {
      countdownEl.textContent = `${secsLeft}s`;
    }
    if (instructionsEl) {
      instructionsEl.textContent =
        'Countdown is active and persists even if you close this page. Take a moment to decide if this is intentional.';
    }
    if (inputEl) {
      inputEl.disabled = true;
      inputEl.placeholder = `Wait ${secsLeft}s before confirming...`;
    }
    if (submitEl) {
      submitEl.disabled = true;
    }
  } else {
    if (countdownEl) {
      countdownEl.textContent = 'Ready';
    }
    if (instructionsEl) {
      instructionsEl.textContent = challenge.phraseRequired
        ? 'Type the exact confirmation phrase below and click Confirm.'
        : 'Countdown complete. Click Confirm to proceed.';
    }
    if (inputEl) {
      inputEl.disabled = !challenge.phraseRequired;
      inputEl.placeholder = challenge.phraseRequired
        ? 'Type the confirmation phrase...'
        : 'Confirmation phrase disabled';
    }
    if (submitEl) {
      submitEl.disabled = false;
    }
  }
}

function renderActiveUnlocksBanner(): void {
  if (!snapshot) {
    return;
  }
  const banner = document.getElementById('active-unlocks-banner');
  const list = document.getElementById('active-unlocks-list');
  if (!banner || !list) {
    return;
  }

  const now = Date.now();
  const active = snapshot.effective.activeUnlocks.filter((u) => u.expiresAt > now);
  if (active.length === 0) {
    banner.classList.add('hidden');
    list.innerHTML = '';
    return;
  }

  banner.classList.remove('hidden');
  list.innerHTML = '';

  mountMascot(document.getElementById('unlocks-mascot'), 'hungry', { size: 62 });

  for (const entry of active) {
    const li = document.createElement('li');
    li.className = 'unlock-item';

    const labelSpan = document.createElement('span');
    const names = entry.restrictionIds
      .map((id) => RESTRICTION_LABELS[id] ?? id)
      .join(', ');
    labelSpan.textContent = `${names} — expires in ${formatRemaining(
      entry.expiresAt - now,
    )}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary';
    btn.textContent = 'Re-lock';
    btn.addEventListener('click', () => {
      void sendRuntimeMessage({ type: 'RELOCK_ONE', unlockId: entry.id }).then((res) => {
        if (res.ok && 'state' in res) {
          snapshot = res.state;
          renderAll();
          showToast('Restriction restored.');
        }
      });
    });

    li.appendChild(labelSpan);
    li.appendChild(btn);
    list.appendChild(li);
  }
}

function renderSettingControl(
  meta: RestrictionSettingMeta,
  ytConfig: YouTubeSiteConfig,
): HTMLElement {
  const row = document.createElement('div');
  row.className = 'setting-row';

  const info = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = meta.label;
  if (meta.optional) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.style.marginLeft = '8px';
    tag.textContent = 'Optional';
    title.appendChild(tag);
  }
  const desc = document.createElement('p');
  desc.textContent = meta.description;
  info.appendChild(title);
  info.appendChild(desc);

  if (meta.kind === 'info') {
    const badge = document.createElement('span');
    badge.className = 'tag tag-preserved';
    badge.textContent = 'Preserved';
    row.appendChild(info);
    row.appendChild(badge);
    return row;
  }

  if (meta.kind === 'boolean') {
    const key = meta.key as keyof YouTubeSiteConfig;
    const label = document.createElement('label');
    label.className = 'switch';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.settingKey = meta.key;
    input.checked = Boolean(ytConfig[key]);
    input.addEventListener('change', () => {
      const nextValue = input.checked;
      const patch: PartialConfigPatch = {
        sites: { youtube: { [key]: nextValue } },
      };
      // Revert visual toggle until friction completes only when friction is actually required.
      if (snapshot) {
        const candidate = applyConfigPatch(snapshot.config, patch);
        if (doesConfigChangeRequireFriction(snapshot.config, candidate).required) {
          input.checked = !nextValue;
        }
      }
      void proposeConfigPatch(patch);
    });

    const slider = document.createElement('span');
    slider.className = 'slider';
    label.appendChild(input);
    label.appendChild(slider);

    row.appendChild(info);
    row.appendChild(label);
    return row;
  }

  if (meta.kind === 'select') {
    const select = document.createElement('select');
    select.dataset.settingKey = meta.key;
    for (const optMeta of meta.options ?? []) {
      const opt = document.createElement('option');
      opt.value = optMeta.value;
      opt.textContent = optMeta.label;
      select.appendChild(opt);
    }
    select.value = ytConfig.relatedVideosMode;
    select.addEventListener('change', () => {
      const nextMode = select.value as RelatedVideosMode;
      const prevMode = snapshot?.config.sites.youtube.relatedVideosMode ?? 'all';
      select.value = prevMode;
      void proposeConfigPatch({
        sites: { youtube: { relatedVideosMode: nextMode } },
      });
    });

    row.appendChild(info);
    row.appendChild(select);
    return row;
  }

  // path-list
  const container = document.createElement('div');
  container.className = 'path-list-wrap';
  container.appendChild(info);

  const addRow = document.createElement('div');
  addRow.className = 'path-add-row';
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = '/gaming or /podcasts';
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'btn btn-secondary';
  addBtn.textContent = 'Add Path';

  addBtn.addEventListener('click', () => {
    const currentPaths = snapshot?.config.sites.youtube.blockedDiscoveryPaths ?? [];
    const sanitized = sanitizeDiscoveryPath(input.value);
    if (!sanitized) {
      showToast('Enter a valid discovery path (protected routes cannot be blocked).');
      return;
    }
    if (currentPaths.includes(sanitized)) {
      input.value = '';
      return;
    }
    input.value = '';
    void proposeConfigPatch({
      sites: {
        youtube: {
          blockedDiscoveryPaths: [...currentPaths, sanitized],
        },
      },
    });
  });

  addRow.appendChild(input);
  addRow.appendChild(addBtn);
  container.appendChild(addRow);

  const chips = document.createElement('div');
  chips.className = 'path-chips';
  chips.dataset.pathChips = meta.key;
  renderPathChips(chips, ytConfig.blockedDiscoveryPaths);
  container.appendChild(chips);
  return container;
}

function renderPathChips(chipsEl: HTMLElement, paths: readonly string[]): void {
  chipsEl.innerHTML = '';
  for (const pathItem of paths) {
    const chip = document.createElement('span');
    chip.className = 'path-chip';
    chip.textContent = pathItem;
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.setAttribute('aria-label', `Remove ${pathItem}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      const currentPaths = snapshot?.config.sites.youtube.blockedDiscoveryPaths ?? [];
      void proposeConfigPatch({
        sites: {
          youtube: {
            blockedDiscoveryPaths: currentPaths.filter((p) => p !== pathItem),
          },
        },
      });
    });
    chip.appendChild(removeBtn);
    chipsEl.appendChild(chip);
  }
}

function syncModulesInPlace(container: HTMLElement, ytConfig: YouTubeSiteConfig): void {
  const modCheckbox = container.querySelector(
    'input[data-module-enable="youtube"]',
  ) as HTMLInputElement | null;
  if (modCheckbox) {
    modCheckbox.checked = ytConfig.enabled;
  }

  for (const input of container.querySelectorAll('input[data-setting-key]')) {
    if (input instanceof HTMLInputElement) {
      const key = input.dataset.settingKey as keyof YouTubeSiteConfig;
      input.checked = Boolean(ytConfig[key]);
    }
  }

  for (const select of container.querySelectorAll('select[data-setting-key]')) {
    if (select instanceof HTMLSelectElement && select.dataset.settingKey === 'relatedVideosMode') {
      select.value = ytConfig.relatedVideosMode;
    }
  }

  const chipsEl = container.querySelector('[data-path-chips="blockedDiscoveryPaths"]');
  if (chipsEl instanceof HTMLElement) {
    renderPathChips(chipsEl, ytConfig.blockedDiscoveryPaths);
  }
}

function renderModules(): void {
  if (!snapshot) {
    return;
  }
  const container = document.getElementById('modules-container');
  if (!container) {
    return;
  }
  const ytConfig = snapshot.config.sites.youtube;

  if (container.querySelector('[data-module-id]')) {
    syncModulesInPlace(container, ytConfig);
    return;
  }

  for (const mod of getAllSiteModules()) {
    const moduleCard = document.createElement('article');
    moduleCard.className = 'card';
    moduleCard.dataset.moduleId = mod.id;

    const header = document.createElement('div');
    header.className = 'module-header';

    const headerText = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = mod.name;
    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.style.marginBottom = '0';
    desc.textContent = mod.description;
    headerText.appendChild(title);
    headerText.appendChild(desc);

    const modSwitch = document.createElement('label');
    modSwitch.className = 'switch';
    const modCheckbox = document.createElement('input');
    modCheckbox.type = 'checkbox';
    modCheckbox.dataset.moduleEnable = mod.id;
    modCheckbox.checked = ytConfig.enabled;
    modCheckbox.setAttribute('aria-label', `Enable ${mod.name} module`);
    modCheckbox.addEventListener('change', () => {
      const nextEnabled = modCheckbox.checked;
      if (!nextEnabled) {
        modCheckbox.checked = true;
      }
      void proposeConfigPatch({
        sites: { youtube: { enabled: nextEnabled } },
      });
    });
    const modSlider = document.createElement('span');
    modSlider.className = 'slider';
    modSwitch.appendChild(modCheckbox);
    modSwitch.appendChild(modSlider);

    header.appendChild(headerText);
    header.appendChild(modSwitch);
    moduleCard.appendChild(header);

    const groupGrid = document.createElement('div');
    groupGrid.className = 'group-grid';

    for (const group of mod.groups) {
      const groupCard = document.createElement('div');
      groupCard.className = 'group-card';
      groupCard.dataset.groupId = group.id;

      const titleRow = document.createElement('div');
      titleRow.className = 'group-title-row';
      const h4 = document.createElement('h4');
      h4.textContent = group.title;
      titleRow.appendChild(h4);

      if (group.preservedNote) {
        const tag = document.createElement('span');
        tag.className = 'tag tag-preserved';
        tag.textContent = 'Preserved';
        titleRow.appendChild(tag);
      }
      groupCard.appendChild(titleRow);

      const gDesc = document.createElement('p');
      gDesc.className = 'group-desc';
      gDesc.textContent = group.description;
      groupCard.appendChild(gDesc);

      if (group.preservedNote) {
        const note = document.createElement('p');
        note.className = 'preserved-note';
        note.textContent = group.preservedNote;
        groupCard.appendChild(note);
      }

      let renderedControlCount = 0;
      for (const setting of group.settings) {
        if (setting.kind === 'info') {
          continue;
        }
        const ctrl = renderSettingControl(setting, ytConfig);
        if (group.preservedNote && renderedControlCount === 0) {
          ctrl.style.marginTop = '12px';
        }
        renderedControlCount += 1;
        groupCard.appendChild(ctrl);
      }

      groupGrid.appendChild(groupCard);
    }

    moduleCard.appendChild(groupGrid);
    container.appendChild(moduleCard);
  }
}

function renderUnlockSettingsForm(): void {
  if (!snapshot) {
    return;
  }
  const countdownInput = document.getElementById(
    'unlock-countdown-input',
  ) as HTMLInputElement | null;
  const durationInput = document.getElementById(
    'unlock-duration-input',
  ) as HTMLInputElement | null;
  const phraseCheck = document.getElementById(
    'unlock-phrase-required',
  ) as HTMLInputElement | null;

  if (countdownInput && document.activeElement !== countdownInput) {
    countdownInput.value = String(snapshot.config.unlock.countdownSeconds);
  }
  if (durationInput && document.activeElement !== durationInput) {
    durationInput.value = String(snapshot.config.unlock.temporaryUnlockMinutes);
  }
  if (phraseCheck) {
    phraseCheck.checked = snapshot.config.unlock.requireConfirmation;
  }
}

function renderAll(): void {
  renderHeaderAndStatus();
  renderCompatCard();
  renderUnlockTargetOptions();
  renderChallengeBanner();
  renderActiveUnlocksBanner();
  renderModules();
  renderUnlockSettingsForm();
}

function bindEvents(): void {
  document.getElementById('open-onboarding-btn')?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'OPEN_ONBOARDING' });
  });

  const masterInput = document.getElementById('master-enabled') as HTMLInputElement | null;
  masterInput?.addEventListener('change', () => {
    const next = masterInput.checked;
    if (!next) {
      masterInput.checked = true;
    }
    void proposeConfigPatch({ masterEnabled: next });
  });

  document.getElementById('grant-perms-btn')?.addEventListener('click', () => {
    void requestYouTubeHostPermissions().then((granted) => {
      if (granted) {
        showToast('YouTube host permissions granted.');
      }
      void refreshBrowserInfo();
    });
  });

  document.getElementById('request-unlock-btn')?.addEventListener('click', () => {
    const select = document.getElementById(
      'unlock-target-select',
    ) as HTMLSelectElement | null;
    const target = select?.value || '*';
    const label = RESTRICTION_LABELS[target] ?? target;

    void sendRuntimeMessage({
      type: 'START_CHALLENGE',
      request: {
        purpose: 'temporary-unlock',
        targetRestrictionIds: [target],
        summary: `Temporarily unlock: ${label}`,
      },
    }).then((res) => {
      if (res.ok && 'state' in res) {
        snapshot = res.state;
        const inputEl = document.getElementById(
          'challenge-input',
        ) as HTMLInputElement | null;
        if (inputEl) {
          inputEl.value = '';
        }
        document.getElementById('challenge-error')?.classList.add('hidden');
        renderAll();
      }
    });
  });

  const challengeInput = document.getElementById(
    'challenge-input',
  ) as HTMLInputElement | null;
  challengeInput?.addEventListener('paste', (event) => {
    event.preventDefault();
    showToast('Please type the confirmation phrase manually.');
  });

  document.getElementById('challenge-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('challenge-error');
    const typed = challengeInput?.value ?? '';

    void sendRuntimeMessage({
      type: 'COMPLETE_CHALLENGE',
      typedPhrase: typed,
    }).then((res) => {
      if (res.ok && 'state' in res) {
        snapshot = res.state;
        if (challengeInput) {
          challengeInput.value = '';
        }
        errorEl?.classList.add('hidden');
        renderAll();
        showToast('Confirmed and applied.');
      } else if (!res.ok && errorEl) {
        const messageMap: Record<string, string> = {
          'countdown-active': 'Please wait until the countdown reaches zero.',
          'phrase-mismatch': 'Confirmation phrase does not match. Check spelling and try again.',
          'challenge-expired': 'This confirmation request expired. Please start again.',
          'no-challenge': 'No active confirmation request.',
        };
        errorEl.textContent = messageMap[res.error] ?? res.error;
        errorEl.classList.remove('hidden');
      }
    });
  });

  document.getElementById('challenge-cancel')?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'CANCEL_CHALLENGE' }).then((res) => {
      if (res.ok && 'state' in res) {
        snapshot = res.state;
        if (challengeInput) {
          challengeInput.value = '';
        }
        document.getElementById('challenge-error')?.classList.add('hidden');
        renderAll();
      }
    });
  });

  document.getElementById('relock-all-btn')?.addEventListener('click', () => {
    void sendRuntimeMessage({ type: 'RELOCK_ALL' }).then((res) => {
      if (res.ok && 'state' in res) {
        snapshot = res.state;
        renderAll();
        showToast('All restrictions restored.');
      }
    });
  });

  document.getElementById('unlock-settings-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const countdownInput = document.getElementById(
      'unlock-countdown-input',
    ) as HTMLInputElement | null;
    const durationInput = document.getElementById(
      'unlock-duration-input',
    ) as HTMLInputElement | null;
    const phraseCheck = document.getElementById(
      'unlock-phrase-required',
    ) as HTMLInputElement | null;

    const countdownSeconds = Number(countdownInput?.value ?? 60);
    const temporaryUnlockMinutes = Number(durationInput?.value ?? 15);
    const requireConfirmation = Boolean(phraseCheck?.checked);

    if (
      !Number.isFinite(countdownSeconds) ||
      countdownSeconds < MIN_COUNTDOWN_SECONDS ||
      countdownSeconds > MAX_COUNTDOWN_SECONDS
    ) {
      showToast(
        `Countdown must be between ${MIN_COUNTDOWN_SECONDS} and ${MAX_COUNTDOWN_SECONDS} seconds.`,
      );
      return;
    }

    if (
      !Number.isFinite(temporaryUnlockMinutes) ||
      temporaryUnlockMinutes < MIN_UNLOCK_MINUTES ||
      temporaryUnlockMinutes > MAX_UNLOCK_MINUTES
    ) {
      showToast(
        `Unlock duration must be between ${MIN_UNLOCK_MINUTES} and ${MAX_UNLOCK_MINUTES} minutes.`,
      );
      return;
    }

    void proposeConfigPatch({
      unlock: {
        countdownSeconds: Math.round(countdownSeconds),
        temporaryUnlockMinutes: Math.round(temporaryUnlockMinutes),
        requireConfirmation,
      },
    });
  });
}

function init(): void {
  bindEvents();
  void refreshState();
  void refreshBrowserInfo();
  subscribeStateChanges(() => {
    void refreshState();
  });

  window.setInterval(() => {
    if (!snapshot) {
      return;
    }
    const now = Date.now();
    const hasExpiredUnlock = snapshot.effective.activeUnlocks.some(
      (u) => u.expiresAt <= now,
    );
    const challengeExpired =
      snapshot.unlockState.pendingChallenge !== null &&
      now >= snapshot.unlockState.pendingChallenge.expiresAt;

    if (hasExpiredUnlock || challengeExpired) {
      void refreshState();
    } else {
      renderChallengeBanner();
      renderActiveUnlocksBanner();
    }
  }, 500);
}

init();
