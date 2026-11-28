# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-28

### Added
- Platform-agnostic core engine for configuration normalization, restriction resolution, and deliberate unlock challenges.
- Persistent local storage (`browser.storage.local`) and `browser.alarms` expiration scheduling with startup reconciliation.
- YouTube website module:
  - Homepage redirect to `/feed/subscriptions` and home feed hiding.
  - Shorts, Playables, Trending/Explore, and custom discovery path blocking via `declarativeNetRequest` and SPA navigation handling.
  - Interface decluttering for Shorts shelves/navigation, Playables, Explore navigation, end screens, autoplay, and optional comments, live chat, and recommendation mixes.
  - Preserved native Subscriptions feed, Search, video playback, and configurable contextual related videos sidebar.
- Deliberate unlock mechanism: persistent countdown (default 60s), generated confirmation phrase verification, automatic expiration (default 15m), immediate re-lock, and friction-gated unlock settings.
- Minimal read-only toolbar popup, dedicated settings page, and blocked destination interstitial page.
- Chromium MV3 and Firefox MV3 build targets, Vitest unit tests, Playwright integration tests, and GitHub Actions CI/CD workflows.
