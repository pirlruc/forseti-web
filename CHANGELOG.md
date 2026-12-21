# Changelog

All notable changes to `forseti-web` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Update npm packages (i18next 27.2.12, jsdom, knip, tsx) and Playwright to 1.66.0 with its matching browser image.
- Dependabot no longer proposes Node majors for the test sidecar alone. Node 25 is past its end of life.

### Fixed

- The E2E API image defaults to the digest in `api.lock`, not to an unpinned local tag. A test keeps the copies equal.
- The scheduled Scorecard workflow starts. GitHub rejected it, because the caller did not match the reusable workflow. The local checks now compare every caller with its pinned workflow.
- `scripts/generate-api.mjs` rejects `.` and `..` in `api.lock`. They could point the download at another page on github.com. The hash check already refused any other file.

## [0.3.0] - 2026-12-20

### Added

- Deviation tabs support the arrow, Home, and End keys and label their panel. The report view is a native modal dialog with Escape, a focus trap, and focus return.
- Messages for the error codes introduced by `forseti-api` v0.3.0, and names for the `deprecated_id` and `threshold_mismatch` findings.
- The release workflow refuses a tag that differs from the `package.json` version.

### Changed

- The theme follows the system until you pick one. Earlier versions stored the first theme they saw.
- The default catalog version is labelled "Latest". It was labelled "All", but it always showed the latest version.
- Reports in the comparison selectors show their short commit, so two reports of one tag can be told apart.
- `api.lock` points to `forseti-api` v0.3.0.

### Fixed

- A "Load more" response for earlier filters no longer adds rows to the current results, and a row that appears on two pages is shown once.
- "Review expired" no longer includes reviews that are due today.
- A failed sign-out keeps you signed in and says that the session may still be active.
- After a session expires, signing in returns you to the page and filters you had open.
- A navigation link to the current page resets its filters, and leaving a crashed page recovers the app.
- Opening a second report quickly can no longer show the first one.
- All timestamps use your locale, and an upcoming review is shown as a warning instead of a problem.
- The app works when the browser blocks `localStorage` or the CSRF cookie is not valid percent-encoding.
- The Playwright suite now tests the bundle built from the checkout. It used to test the web release inside the API image.
- The weekly mutation run finishes inside its time limit. It runs the tests in one process.
- Dependabot tracks the image digests in `compose.e2e.yaml`. Its Docker job failed because there is no root Dockerfile.

### Security

- Development dependencies `minimatch` and `qs` are raised to patched versions with npm `overrides`.
- `scripts/generate-api.mjs` passes the verified OpenAPI bytes directly to the generator instead of through a temporary file.

## [0.2.1] - 2026-12-16

### Added

- Dynamic `document.title` per route, inline SVG favicon, `aria-pressed` on facets, `role="tablist"`/`role="tab"`/`aria-selected` on deviation tabs, and `role="status"`/`aria-live="polite"` on loading and status banners.
- Pack and category human labels from `/api/v1/packs` and `/api/v1/categories`, disabled empty `"Clear filters"`, `deprecated` badges in version history, `"—"` and `latest_status` badge on `/repos`, `Intl.DateTimeFormat` timestamps + monospace `guardrails_commit` on `/repos/:owner/:name`, `badge-warn` vs `badge-danger` differentiation on `/deviations`, and `"Importing…"` + empty state on `/admin/import`.

### Fixed

- Preserve deep-link across login, surface `/auth/me` non-401 errors with retry, redirect authenticated `/login`, and reset session on mid-session `401`.
- Guard `decodeURIComponent` with `try/catch` in route parsing.
- Preserve tag input on fetch error and reset file input after successful upload on `/admin/import`.
- Use unique row `data-testid` (`deviation-row-<id>`) and align diff badge semantics (`badge-danger` for added, `badge-ok` for removed).

## [0.2.0] - 2026-12-15

### Added

- Dark theme (`prefers-color-scheme: dark` + `theme-toggle`), `:focus-visible` focus rings, `.skip-link`, ARIA landmarks, `ErrorBoundary`, and responsive `.table-scroll` + collapsible mobile facets.
- `GuardrailsPage`: total count, active filter chips, language badges, `<option value="">` version selector, `popstate` URL sync, and `loadingMore` double-click guard.
- `GuardrailDetailPage`: metadata badges, split `value`/`why` columns, and clickable version history links.
- `ReposPage` & `RepoDetailPage`: repository search/sort, `last_report_at` timestamps, report detail modal (`GET /api/v1/reports/:id`), `before → after` diffs, and single-report diff guard.
- `DeviationsPage`: `"Guardrail"` column header, full columns (`key`, `org_default`, `repo_value`, `why`, `owner`), `repo`/`gid`/`sort` filters with URL sync, `review_after` on the 30-day due tab, and localized finding badges.
- `AdminImportPage`: imported timestamp and SHA columns, created-vs-idempotent result banner, and dismiss button.

### Fixed

- `AppLink`: preserve native browser behavior for modifier/middle clicks (`Ctrl`/`Cmd`/`Shift`/`Alt`).
- `useAsyncData`: clear stale `data` on loader change or error.
- Pin `api.lock` to `forseti-api` `v0.2.4` and update `nodedevops` (`1.4.0`), `containerdevops` (`6.16.1`), and `setup-node` (`v7.2.0`).

## [0.1.0] - 2026-12-08

### Added

- React 19 + Vite 8 + TypeScript 6 strict SPA implementing `/login`, `/guardrails`, `/guardrails/:gid`, `/repos`, `/repos/:owner/:name`, `/deviations`, and `/admin/import`.
- SHA-256-verified OpenAPI TypeScript code generation (`api.lock`, `scripts/generate-api.mjs`) and CSRF-aware `openapi-fetch` client (`src/api/client.ts`).
- Pure URL-synced filter/pagination reducer with `APP-PAGE-001` non-advancing cursor guard and `fast-check` property tests (`NODE-TEST-006`).
- `i18next` localization catalog covering all UI strings and RFC 9457 API error codes (`APP-I18N-001`) with `data-testid` selectors (`APP-I18N-002`).
- Bundle size budget check (`scripts/check-bundle-budget.mjs`), Playwright E2E harness (`compose.e2e.yaml`, `e2e/`), weekly StrykerJS mutation workflow (`NODE-TEST-005`), and signed release packaging (`forseti-web-dist.tar.gz`).
