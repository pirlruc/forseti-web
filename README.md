# forseti-web

Frontend Single Page Application for **Forseti** — the internal engineering guardrails catalog browser and tag-time deviation dashboard served by [`pirlruc/forseti-api`](https://github.com/pirlruc/forseti-api).

## Features

- **Guardrails catalog (`/guardrails`, `/guardrails/:gid`):** Debounced full-text search, live facet sidebar (`kind`, `pack`, `language`, `category`), version and deprecated filters synced with URL query parameters, cursor pagination (`APP-PAGE-001`), numeric thresholds, upstream GitHub source links, deviating repository links, and cross-version text history.
- **Repositories & tag diffs (`/repos`, `/repos/:owner/:name`):** Per-repository tag report timeline, findings count badges, and interactive diff comparison between any two tag reports (`added`, `removed`, `changed`).
- **Deviations dashboard (`/deviations`):** Filterable active deviations table with **All**, **Review expired**, and **Due in 30 days** tabs plus finding-type filtering.
- **Admin import (`/admin/import`):** Trigger GitHub Release catalog fetches by tag or upload exported catalog JSON files directly.

## Development & Verification

Requires Node.js 24+ (or Docker with `node:24-slim`).

```bash
# Regenerate typed OpenAPI client from a local forseti-api checkout
FORSETI_API_SPEC=../forseti-api/openapi.json npm run generate:api

# Run full local CI parity (lint, typecheck, 95/95 coverage, bundle budget, Docker lint, Playwright E2E)
bash scripts/check-ci-local.sh
```

## Release Artifacts

Tagged releases (`vX.Y.Z`) publish a deterministic `forseti-web-dist.tar.gz` bundle accompanied by a `.sha256` checksum, Sigstore `.sigstore.json` bundle, and GitHub SLSA build provenance attestation (`SC-SIGN-001`, `SC-PROV-001`).

## License

[MIT](LICENSE)
