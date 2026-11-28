# Sift

**Sift** is an open-source browser extension that helps you regain control over your online behavior by removing engagement-driven distractions, restricting unwanted discovery feeds, and introducing deliberate friction before temporarily reversing restrictions.

> **Scope:** Sift is a personal digital-environment customization tool focused on intentional consumption — not an ad blocker, parental control software, or activity tracker. Everything runs 100% locally in your browser.

---

## Philosophy

- Remove distractions rather than hiding notifications.
- Preserve useful functionality and intentional discovery.
- Make distracting behavior harder to reach.
- Make restrictions difficult to reverse impulsively.
- Collect, transmit, or analyze zero user data.

---

## Supported Browsers

- **Google Chrome** (Desktop, Manifest V3)
- **Brave** (Desktop, Manifest V3)
- **Microsoft Edge** (Desktop, Manifest V3)
- **Mozilla Firefox** (Desktop 113+, Manifest V3)
- **Mozilla Firefox for Android** (120+, compatible Manifest V3 architecture)

---

## Feature Overview (YouTube Module)

### Preserved Intentional Functionality
- **Subscriptions feed** (`/feed/subscriptions`) — kept intact with native upload ordering and filters.
- **Search & search results** (`/results`) — search queries, results, and filters work normally.
- **Video playback & descriptions** (`/watch`) — normal video playback and descriptions remain unaffected.
- **Contextual related videos** — watch-page sidebar remains visible by default (configurable to *All*, *Same channel only*, or *Hidden*).
- **Channel pages & explicit playlists** — channel pages and user-opened playlists remain accessible.

### Enabled Restrictions by Default
- **Homepage redirect & feed removal** — redirects `youtube.com/` to `/feed/subscriptions` and hides the home recommendation grid.
- **Shorts blocking** — blocks `/shorts/*` routes (both direct navigation and SPA transitions) and hides Shorts shelves and navigation links.
- **Playables blocking** — blocks `/playables` and `/gaming/playables` routes and hides Playables sections.
- **Trending / Explore blocking** — blocks `/feed/trending`, `/feed/explore`, and configurable custom discovery paths, and hides Explore navigation entries.
- **Autoplay disabled** — switches off the player Autoplay toggle on watch pages without disrupting explicit playlists.
- **End-screen recommendations hidden** — removes up-next cards and overlay suggestions at the end of videos.

### Optional Distraction Controls
- Hide video comments
- Hide live chat
- Hide auto-generated recommendation mixes (`Mix` / `RD` playlists)
- Restrict watch-page related videos to the same channel or hide the sidebar completely

### Deliberate Unlock Mechanism
- Toolbar popup shows live restriction status and opens Settings — **no quick disable toggle or one-click bypass**.
- Temporarily unlocking restrictions, relaxing protections, or changing unlock settings requires:
  1. Starting a persistent countdown (default **60 seconds**, survives closing/reopening Settings and browser restarts).
  2. Typing a generated confirmation phrase manually.
- Temporary unlocks automatically expire after **15 minutes** (configurable) via `browser.alarms` and startup reconciliation.
- Re-locking restrictions early or making restrictions stricter takes effect immediately.

---

## Permissions & Privacy

Sift requests only the minimal permissions required to function locally:

| Permission | Purpose |
| --- | --- |
| `storage` | Persist local configuration, challenge timestamps, and temporary unlock expirations |
| `alarms` | Automatically restore restrictions when a temporary unlock expires |
| `declarativeNetRequestWithHostAccess` | Redirect YouTube homepage and block Shorts, Playables, and Explore at the network layer |
| Host access (`youtube.com`, `www.youtube.com`, `m.youtube.com`) | Apply navigation rules and DOM decluttering on YouTube web pages |

- **No analytics or telemetry**
- **No external network requests or remote code**
- **No accounts or cloud synchronization**
- **No browsing history collection**

### Visual Identity
Sift features a rough, hand-drawn forest spirit mascot across its toolbar icon, popup, settings, onboarding guide, and blocked destination page—reflecting its personality of eagerly devouring algorithmic clutter while leaving intentional tools alone. Transparent mascot and toolbar icons are generated locally from [assets/mascot-source.jpg](assets/mascot-source.jpg) via `npm run generate:icons`.

---

## Installation (Local Build)

### Prerequisites
- Node.js 22+ and npm

### Build from Source
```bash
git clone https://github.com/SirDany/Sift.git
cd Sift
npm install
npm run build          # Chromium MV3 -> .output/chrome-mv3
npm run build:firefox  # Firefox MV3  -> .output/firefox-mv3
```

### Load in Chrome / Brave / Edge
1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `.output/chrome-mv3`.

### Load in Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `.output/firefox-mv3/manifest.json`.
3. Grant YouTube host access in **Sift Settings → General → Browser Compatibility** if prompted.

---

## Development Setup

```bash
npm run dev            # Live reload for Chromium
npm run dev:firefox    # Live reload for Firefox MV3
npm run typecheck      # WXT prepare + TypeScript strict check
npm test               # Vitest unit tests
npm run test:e2e       # Playwright Chromium integration tests (after npm run build)
npm run zip            # Package Chromium zip in .output/
npm run zip:firefox    # Package Firefox zip in .output/
```

### Architecture Overview
- `src/core/` — Platform-agnostic configuration normalization, restriction evaluation, unlock/cooldown state machine, and typed runtime messaging.
- `src/storage/` — Local persistence (`browser.storage.local`) with injectable storage adapter for unit tests.
- `src/navigation/` — URL evaluator, `declarativeNetRequest` compiler/sync, and SPA navigation watcher.
- `src/modules/` — Extensible `SiteModule` registry (`src/modules/registry.ts`) and isolated YouTube module (`routes.ts`, `selectors.ts`, `css.ts`, `dom.ts`, `controller.ts`).
- `src/entrypoints/` — WXT MV3 background service worker, YouTube content script, popup, settings page, and blocked interstitial page.

---

## Known Limitations

- **Not tamper-proof security:** Any browser extension can be disabled or uninstalled through browser extension management, or bypassed in Private/Incognito windows where extensions are not enabled.
- **YouTube DOM changes:** While Sift isolates selectors with semantic fallbacks and fails open to avoid breaking playback, YouTube layout updates may occasionally require selector updates in `src/modules/youtube/selectors.ts`.
- **Firefox Android:** Architecture targets MV3 compatibility, though mobile add-on signing and host-permission UX depend on Firefox for Android release support.

---

## License

MIT — see [LICENSE](LICENSE).
