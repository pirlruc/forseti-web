# AI Agent Handoff

Living snapshot for the next agent. The authored backlog is [`docs/issues.yml`](issues.yml). Do not copy it here.

**Last updated:** 2026-12-08
**Last agent focus:** Implemented `FRW-WEB-001` (`forseti-web` `v0.1.0`: React 19 / Vite 8 / TypeScript 6 SPA, `openapi-fetch` client, `fast-check` properties, 95/95 coverage, Playwright E2E, and signed release workflow) on `feature-web-v0-1-0`.

---

## What this repo is

Public Vite 8 / React 19 / TypeScript 6 frontend SPA (`pirlruc/forseti-web`), released as a signed tarball (`forseti-web-dist.tar.gz`) consumed by [`pirlruc/forseti-api`](https://github.com/pirlruc/forseti-api).

**Visibility rule (A1):** This repository is **public**. NEVER commit real exported guardrails catalog files, guardrail text, or rationale here. All committed fixtures use synthetic placeholder versions (`0.0.0-synthetic`, `0.0.1-synthetic`).

## Pins

- `docs/guardrails`: annotated tag `1.21.0` (`8dc0fe022d8a87232ed30ecd394295bd99d2864b`)
- `.github/scaffold`: annotated tag `1.20.0` (`34a6801ce1fb5a65c2ee8b1ed45fb0bdb61a89a8`)
- `nodedevops`: `1.3.0` (`0840bcd1d98663653883c778e6bdde5de34df1d4`)
- `commondevops`: `v6.19.0` (`1a22d46de18ac1d0d427c708d455329da387fada`)
- `containerdevops`: `6.15.0` (`d68ecd9aee85456463a8295e48d410ea66001779`)
- `@playwright/test` & `mcr.microsoft.com/playwright`: `v1.65.2-noble@sha256:d25b33f3d4d72b7cdc149823ebe8ced8df5d9cd2ceb543cfc92e1bfac071d2e5`

## Delivery status

| Item | Status |
|------|--------|
| Initial scaffold seed (`main`, `--archetype service`) | done |
| `FRW-WEB-001` SPA, generated OpenAPI client, 95/95 tests, Playwright E2E, CI/release | in-progress (local parity on `feature-web-v0-1-0`; awaiting P8.1 PR/release `v0.1.0` and P8.3 `api.lock` pin) |

## Verification

```bash
bash scripts/check-ci-local.sh
```

## Known pitfalls

- **Host Node 22 vs Node 24 (`NODE-RUN-001`):** Local hosts running Node 22 run `npm` / `node` commands inside digest-pinned `node:24-slim` via `scripts/check-ci-local.sh` so coverage and lockfile behavior match `nodedevops` `1.3.0`.
- **TypeScript 6 + `openapi-typescript@7.13.0`:** `.npmrc` sets `legacy-peer-deps=true` (matching `moneta-web`).
- **First-cycle `api.lock` bootstrap:** Before `forseti-api` `v0.1.0` releases in P8.2, `api.lock` carries `bootstrap_commit` so CI `e2e` builds `forseti:local` from that commit with `--build-context web-assets=./dist`. P8.3 replaces `api.lock` with the released `forseti-api` `v0.1.0` OpenAPI asset and signed GHCR image digest.

## Suggested next work

- Complete P7 local end-to-end integration against real `guardrails` `1.21.0` index in scratch dir.
- Release `forseti-web` `v0.1.0` (P8.1), then after `forseti-api` `v0.1.0` ships (P8.2), open the P8.3 follow-up PR pinning `api.lock`.

*Last updated: 2026-12-08 — implemented `FRW-WEB-001` on `feature-web-v0-1-0`.*
