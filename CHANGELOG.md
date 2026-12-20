# Changelog

All notable changes to `forseti-web` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
