#!/usr/bin/env bash
# Local CI parity runner for forseti-web (CI-008).
# ci-jobs: node-quality e2e container-iac docs pins secrets-sast supply-chain suppressions scaffold-verify codeql dependency-review required
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

NODE_IMAGE="node:24-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f"
PW_IMAGE="mcr.microsoft.com/playwright:v1.66.0-noble@sha256:34fd38488e4367bb217f88795119f8f07eb2822ee8684d7f24d3430945319bbe"

# A1 public repository hygiene check: zero exported catalog index references.
A1_TOKEN="guardrails""-index"
if git grep -n "${A1_TOKEN}" -- ':!docs/guardrails' ':!.github/scaffold' ':!scripts/check-ci-local.sh'; then
	echo "A1 violation: banned token found in tracked files" >&2
	exit 1
fi

python3 scripts/lint-doc-links.py
python3 scripts/validate-yaml.py \
	.syft.yaml \
	compose.e2e.yaml \
	docs/issues.yml \
	docs/guardrail-deviations.yml \
	docs/issues-sync-targets.yml \
	.github/dependabot.yml \
	.github/workflows/ci.yml \
	.github/workflows/release.yml \
	.github/workflows/stryker.yml \
	.github/workflows/scorecard.yml
python3 .github/scaffold/scripts/check-reusable-callers.py .github/workflows/*.yml
python3 scripts/check_suppressions.py --base main
bash scripts/check-submodule-pins.sh

# Node 24 parity: prefer host node >= 24, otherwise run in pinned node:24-slim.
run_node_checks() {
	npm ci --no-fund --no-audit
	npm run lint
	npm run typecheck
	npm run test:coverage
	npm run build
	npm audit --audit-level=high
}

if command -v node >/dev/null 2>&1 && [ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 24 ]; then
	run_node_checks
else
	docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp \
		-v "${ROOT}:/work" -w /work "${NODE_IMAGE}" sh -eu -c '
			npm ci --no-fund --no-audit
			npm run lint
			npm run typecheck
			npm run test:coverage
			npm run build
			npm audit --audit-level=high
		'
fi

bash scripts/check-ci-docker.sh

# Playwright E2E against compose.e2e.yaml (uses FORSETI_API_IMAGE or api.lock image).
if [ -z "${FORSETI_API_IMAGE:-}" ] && [ -f api.lock ]; then
	FORSETI_API_IMAGE="$(python3 -c 'import json; print(json.load(open("api.lock"))["image"])')"
	export FORSETI_API_IMAGE
fi
cleanup() {
	docker compose -f compose.e2e.yaml --project-name forseti-e2e down -v >/dev/null 2>&1 || true
}
trap cleanup EXIT

E2E_DB_PASS="$(openssl rand -hex 16)"
POSTGRES_PASSWORD="${E2E_DB_PASS}"
FORSETI_SESSION_SECRET="$(openssl rand -hex 32)"
export E2E_DB_PASS POSTGRES_PASSWORD FORSETI_SESSION_SECRET
docker compose -f compose.e2e.yaml --project-name forseti-e2e up -d --build --wait
docker compose -f compose.e2e.yaml --project-name forseti-e2e exec -T api \
	forseti create-admin --username admin --display-name "E2E Admin" --password forseti-e2e-password-123
docker run --rm --network host --user "$(id -u):$(id -g)" -e HOME=/tmp \
	-v "${ROOT}:/work" -w /work "${NODE_IMAGE}" node e2e/seed-e2e.mjs
docker run --rm --network host \
	-e FORSETI_E2E_URL=http://127.0.0.1:8090 \
	-v "${ROOT}:/work" -w /work "${PW_IMAGE}" npx playwright test

echo "forseti-web local CI ok"
