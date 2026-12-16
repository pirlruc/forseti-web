# AI Agent Handoff

Living snapshot for the next agent. The authored backlog is [`docs/issues.yml`](issues.yml). Do not copy it here.

**Last updated:** 2026-12-15
**Last agent focus:** Wave 2 UI/UX overhaul, 13 bug fixes, `api.lock` pinned to `pirlruc/forseti-api` `v0.2.4` (`ghcr.io/pirlruc/forseti@sha256:aab85b2f3022d5ebcb75b6d8ce77efd917b22919ee3ab4ee17850d3499d376d0`), ready for `v0.2.0`.

---

## What this repo is

Public Vite 8 / React 19 / TypeScript 6 frontend SPA (`pirlruc/forseti-web`), released as a signed tarball (`forseti-web-dist.tar.gz`) consumed by [`pirlruc/forseti-api`](https://github.com/pirlruc/forseti-api).

**Visibility rule (A1):** This repository is **public**. NEVER commit real exported guardrails catalog files, guardrail text, or rationale here. All committed fixtures use synthetic placeholder versions (`0.0.0-synthetic`, `0.0.1-synthetic`).

## Pins

- `docs/guardrails`: annotated tag `1.21.0` (`8dc0fe022d8a87232ed30ecd394295bd99d2864b`)
- `.github/scaffold`: annotated tag `1.20.0` (`34a6801ce1fb5a65c2ee8b1ed45fb0bdb61a89a8`)
- `nodedevops`: `1.4.0` (`7b21c748677de117970eaf8dfdc06b0c2c7fcc48`)
- `commondevops`: `v6.19.0` (`1a22d46de18ac1d0d427c708d455329da387fada`)
- `containerdevops`: `6.16.1` (`dd23f7c382691b2481641cd45c38bb0ef5ad3211`)
- `@playwright/test` & `mcr.microsoft.com/playwright`: `v1.65.2-noble@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5`

## Delivery status

| Item | Status |
|------|--------|
| Initial scaffold seed (`main`, `--archetype service`) | done |
| `FRW-WEB-001` SPA, generated OpenAPI client, 95/95 tests, Playwright E2E, CI/release | done (`v0.1.0` released) |
| `FRW-WEB-002` Wave 2 UI/UX overhaul, 13 bug fixes, `api.lock` `forseti-api` `v0.2.4` | done (`v0.2.0` + `v0.2.1` polish/fixes) |

## Verification

```bash
bash scripts/check-ci-local.sh
```

## Known pitfalls

- **Host Node 22 vs Node 24 (`NODE-RUN-001`):** Local hosts running Node 22 run `npm` / `node` commands inside digest-pinned `node:24-slim` via `scripts/check-ci-local.sh` so coverage and lockfile behavior match `nodedevops` `1.3.0`.
- **TypeScript 6 + `openapi-typescript@7.13.0`:** `.npmrc` sets `legacy-peer-deps=true` (matching `moneta-web`).
- **First-cycle `api.lock` bootstrap:** Before `forseti-api` `v0.1.0` releases in P8.2, `api.lock` carries `bootstrap_commit` so CI `e2e` builds `forseti:local` from that commit with `--build-context web-assets=./dist`. P8.3 replaces `api.lock` with the released `forseti-api` `v0.1.0` OpenAPI asset and signed GHCR image digest.

## Suggested next work

- All Wave 1 deliverables (`FRW-WEB-001`) are complete and verified.

*Last updated: 2026-12-15 — pinned `api.lock` to `forseti-api` `v0.1.2`.*
