# Contributing to Sift

Thank you for helping keep the web calmer and more intentional.

## Development Setup

```bash
npm install
npm run typecheck
npm test
npm run build
npm run test:e2e
```

## Architecture Principles

1. **Keep the core platform-agnostic.** `src/core/` and `src/storage/` must never import site-specific logic or selectors.
2. **Isolate site selectors.** All YouTube DOM selectors belong in `src/modules/youtube/selectors.ts` with clear documentation and semantic fallbacks.
3. **Preserve intentional consumption.** Never break video playback, Subscriptions ordering/filtering, Search, or default contextual watch-page recommendations.
4. **Fail open on DOM changes.** If an element cannot be matched unambiguously, leave it alone rather than hiding unrelated content.
5. **Preserve privacy.** Zero external network requests, zero telemetry, zero remote code.

## Adding a New Website Module

1. Create a new directory under `src/modules/<site>/` implementing the `SiteModule` interface (`src/modules/youtube/index.ts`).
2. Add site configuration defaults and normalization in `src/core/defaults.ts`, `src/core/types.ts`, and `src/core/config.ts`.
3. Register the module in `src/modules/registry.ts`.
4. Add a dedicated content script entrypoint under `src/entrypoints/` scoped strictly to that site's hostnames.
5. Add unit tests under `tests/unit/` covering URL classification, DNR rules, and DOM behavior.

## Pull Request Checklist

- `npm run typecheck` passes with zero errors.
- `npm test` passes with new/updated unit tests.
- `npm run build` and `npm run build:firefox` succeed.
- `npm run test:e2e` passes for Chromium integration scenarios.
- `CHANGELOG.md` is updated under `[Unreleased]` when behavior changes.
