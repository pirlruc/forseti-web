# Changelog

All notable changes to `forseti-web` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-08

### Added

- React 19 + Vite 8 + TypeScript 6 strict SPA implementing `/login`, `/guardrails`, `/guardrails/:gid`, `/repos`, `/repos/:owner/:name`, `/deviations`, and `/admin/import`.
- SHA-256-verified OpenAPI TypeScript code generation (`api.lock`, `scripts/generate-api.mjs`) and CSRF-aware `openapi-fetch` client (`src/api/client.ts`).
- Pure URL-synced filter/pagination reducer with `APP-PAGE-001` non-advancing cursor guard and `fast-check` property tests (`NODE-TEST-006`).
- `i18next` localization catalog covering all UI strings and RFC 9457 API error codes (`APP-I18N-001`) with `data-testid` selectors (`APP-I18N-002`).
- Bundle size budget check (`scripts/check-bundle-budget.mjs`), Playwright E2E harness (`compose.e2e.yaml`, `e2e/`), weekly StrykerJS mutation workflow (`NODE-TEST-005`), and signed release packaging (`forseti-web-dist.tar.gz`).
