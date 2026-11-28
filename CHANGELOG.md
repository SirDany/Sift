# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-11-28

### Added
- Global view-count hiding across Subscriptions, Search results, Channel overviews, and Watch-page recommendations (`#related`), reinforced with inline `display: none !important` and `<style>` end-of-`<head>` placement so YouTube's stylesheets never win the cascade.
- Channel popularity stat hiding (`hideChannelStats`) across Watch-page owner subscriber counts (`#owner-sub-count`), Search channel cards, and Channel overview headers while preserving the explicit Channel About/Details modal.
- Unified clean Search results overview (`cleanSearchResults`) matching Subscriptions Grid or List + Title-First layout without video descriptions or view counts, plus Title-First / List / watched-dimming support on Channel overview pages.
- Schema v2 migration enabling intentional-consumption layout & de-metricizing defaults (`subscriptionsTitleFirst`, `dimWatchedVideos`, `hideSubscriptionViewCounts`, `hideCollabVideos`, `hideWatchEngagement`, `hideChannelStats`, `cleanSearchResults`) while keeping `subscriptionsListView` off by default.

## [0.2.3] - 2026-11-28

### Fixed
- Added direct CSS and DOM handling for YouTube's 2026 `ytContentMetadataViewModel` view counters (`.ytContentMetadataViewModelLeadingIcon`, `.ytContentMetadataViewModelMetadataText`, `.ytContentMetadataViewModelDelimiter`, and spelled-out `aria-label` multipliers like `"68 thousand views"`), and updated Title-First CSS for `.ytLockupMetadataViewModelTitle`.

## [0.2.2] - 2026-11-28

### Fixed
- Added detection for YouTube's compact icon-only view counters (`▷ 65K` without the word `"views"`), hiding both the play icon and count while preserving channel names, verified badges, durations, and upload times.

## [0.2.1] - 2026-11-28

### Fixed
- Expanded Subscriptions and watch-page view-count hiding to match localized abbreviations (e.g., `Mio. Aufrufe`, `Tsd. Aufrufe`), narrow non-breaking spaces, modern `yt-content-metadata-view-model` nested spans, watch tooltips/factoids, and active SPA `ytd-browse` containers.

## [0.2.0] - 2026-11-28

### Added
- Mascot visual identity across toolbar icons, popup, settings, blocked interstitial, and first-run onboarding page (`onboarding.html`), plus harmonized hand-drawn sketchbook light/dark theme.
- Sidebar hiding for the YouTube Home button, modern Explore categories, and "More from YouTube" sections while preserving Subscriptions, You/History/Playlists, and Settings.
- Optional YouTube Subscriptions controls: title-first emphasis, single-column list view, greying out videos watched >= 60%, hiding view counts under titles, and hiding collaboration uploads from other channels.
- Optional Watch Page Metrics toggle to hide video view counts and like/dislike buttons while preserving upload date, Share, and Save.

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
