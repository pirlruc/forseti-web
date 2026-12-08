# AI Agent Handoff

Living snapshot for the next agent. The authored backlog is [`docs/issues.yml`](issues.yml). Do not copy it here.

**Last updated:** 2026-12-08
**Last agent focus:** Initialized `pirlruc/forseti-web` (public) from `github-scaffold` `1.20.0` (`--archetype service`) and `guardrails` `1.21.0`.

---

## What this repo is

Public React 19 / Vite 8 / TypeScript 6 SPA (`pirlruc/forseti-web`) for Forseti.

**Visibility rule (A1):** This repository is **public**. NEVER commit exported guardrails index files, guardrail text, or rationale here. All committed fixtures must be synthetic (`"guardrails_version": "0.0.0-synthetic"`).

## Pins

- `docs/guardrails`: annotated tag `1.21.0` (`8dc0fe022d8a87232ed30ecd394295bd99d2864b`)
- `.github/scaffold`: annotated tag `1.20.0` (`34a6801ce1fb5a65c2ee8b1ed45fb0bdb61a89a8`)

## Delivery status

| Item | Status |
|------|--------|
| Initial scaffold seed (`main`, `--archetype service`) | done |
| P5 SPA implementation (`FRW-WEB-001`) | todo |

## Verification

```sh
sh scripts/check-submodule-pins.sh
```

## Known pitfalls

- `common-scaffold-verify.yml` reads private `docs/guardrails` via `packs_token: ${{ secrets.GUARDRAILS_READ_TOKEN }}`.
- GHCR CI images (`ci-lint`, `ci-supply-chain`) require **Manage Actions access (Read)** in GitHub Packages settings.

## Suggested next work

- Set `GUARDRAILS_READ_TOKEN` secret and GHCR access (`ci-lint`, `ci-supply-chain`).
- Implement P5 SPA, client, property tests, and Playwright e2e (`feature-web-v0-1-0`).

*Last updated: 2026-12-08 — initialized repository from `github-scaffold` `1.20.0`.*
