# forseti-web

Web user interface for Forseti, a guardrails catalogue browser and deviation tracker.

## Architecture

- Single-page application built with React 19, Vite 8, and TypeScript 6 (strict mode).
- Typed HTTP client generated from the `forseti-api` OpenAPI 3.1 contract (`openapi-fetch`).
- Released as a signed static bundle (`forseti-web-dist.tar.gz`) consumed by `forseti-api` at container build time.

## Views

- `/guardrails` — Full-text search and faceted filtering across guardrails by pack, kind, language, category, and version.
- `/guardrails/:gid` — Rule details, threshold defaults, deviating repositories, and cross-version history.
- `/repos` and `/repos/:owner/:name` — Tracked repositories, release tag timelines, findings badges, and tag-to-tag diffs.
- `/deviations` — Active deviations dashboard with finding filters and review-date tabs.
- `/admin/import` — Import guardrails index releases by tag or file upload.

## License

MIT — see [LICENSE](LICENSE).
