# AI Agent Handoff

Living snapshot for the next agent. The authored backlog is [`docs/issues.yml`](issues.yml). Do not copy it here.

**Last updated:** 2026-12-20
**Last agent focus:** `FRW-WEB-003` correctness and accessibility fixes (`v0.3.0`), with `api.lock` on `pirlruc/forseti-api` `v0.3.0`.

---

## What this repo is

Public Vite 8 / React 19 / TypeScript 6 frontend SPA (`pirlruc/forseti-web`), released as a signed tarball (`forseti-web-dist.tar.gz`) consumed by [`pirlruc/forseti-api`](https://github.com/pirlruc/forseti-api).

**Visibility rule (A1):** This repository is **public**. NEVER commit real exported guardrails catalog files, guardrail text, or rationale here. All committed fixtures use synthetic placeholder versions (`0.0.0-synthetic`, `0.0.1-synthetic`).

## Pins

- `docs/guardrails`: annotated tag `1.21.0` (`8dc0fe022d8a87232ed30ecd394295bd99d2864b`)
- `.github/scaffold`: annotated tag `1.20.0` (`34a6801ce1fb5a65c2ee8b1ed45fb0bdb61a89a8`)
- `nodedevops`: `1.4.0` (`7b21c748677de117970eaf8dfdc06b0c2c7fcc48`)
- `commondevops`: `v6.20.1` (`b42163fe5b4b922f545fb1811d0397ac1d70af08`), also the source of `scripts/check_suppressions.py` and `scripts/suppression_*.py`
- `containerdevops`: `6.17.1` (`0932e93c135aff3a2fc90c358cd45a8cdbc13f4a`)
- `@playwright/test` & `mcr.microsoft.com/playwright`: `v1.66.0-noble@sha256:34fd38488e4367bb217f88795119f8f07eb2822ee8684d7f24d3430945319bbe`

## Delivery status

| Item | Status |
|------|--------|
| Initial scaffold seed (`main`, `--archetype service`) | done |
| `FRW-WEB-001` SPA, generated OpenAPI client, 95/95 tests, Playwright E2E, CI/release | done (`v0.1.0` released) |
| `FRW-WEB-002` Wave 2 UI/UX overhaul, 13 bug fixes, `api.lock` `forseti-api` `v0.2.6` | done (`v0.2.0` + `v0.2.1` + `api.lock` `v0.2.6`) |
| `FRW-WEB-003` Wave 3 fixes, e2e against the checkout build, patched dev dependencies | done (`v0.3.0`) |

## Verification

```bash
bash scripts/check-ci-local.sh
```

## Known pitfalls

- **Host Node 22 vs Node 24 (`NODE-RUN-001`):** Local hosts running Node 22 run `npm` / `node` commands inside digest-pinned `node:24-slim` via `scripts/check-ci-local.sh` so coverage and lockfile behavior match `nodedevops` `1.3.0`.
- **TypeScript 6 + `openapi-typescript@7.13.0`:** `.npmrc` sets `legacy-peer-deps=true` (matching `moneta-web`).
- **API image digest:** `api.lock`, `e2e/Dockerfile.api`, and `compose.e2e.yaml` hold the same digest, and `src/test/hygiene.test.ts` checks it. Change all three together. To test a local API build, set `FORSETI_API_IMAGE=forseti:local`.
- **E2E serves `dist/`:** `e2e/Dockerfile.api` copies this checkout's `dist/` over the SPA inside the API image. Run `npm run build` first. The first Playwright test fails when the served page is not that build.
- **npm `overrides`:** `package.json` raises `minimatch` for `@stryker-mutator/core` and `qs` for `typed-rest-client`, because both pin vulnerable versions. Remove an override once upstream moves.
- **Pages remount on navigation:** `App` gives each visit a new key, so a page reads its filters from the URL once. Do not add effects that copy the URL into state.
- **Suppression gate reads commits:** `scripts/check_suppressions.py` compares commits with `main`. Commit before you rely on its result.
- **Playwright:** `@playwright/test` and the browser image must have the same version. Dependabot raises only the npm package, so raise the image in `ci.yml` and `scripts/check-ci-local.sh` in the same pull request.
- **StrykerJS:** The command runner needs `ps`, which `node:24-slim` lacks. Use the Playwright image.

## Suggested next work

- No open items. See the issue list.

*Last updated: 2026-12-21 — the scheduled workflows start, and the E2E API image is pinned by digest.*
