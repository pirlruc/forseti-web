#!/usr/bin/env bash
# Containerized workflow lint, shellcheck, zizmor, and secret scanning (CI-008).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

CI_LINT_IMAGE="ghcr.io/pirlruc/ci-lint@sha256:5968a067a5637d00e4752f5c76c5bb0da26efc8cf5b2fb867eee1d0a335df54f"

docker run --rm -v "${ROOT}:/work" -w /work "${CI_LINT_IMAGE}" sh -eu -c '
  actionlint
  shellcheck scripts/*.sh
  zizmor --offline .github/workflows/ci.yml .github/workflows/release.yml .github/workflows/stryker.yml
  gitleaks dir --no-banner --redact --verbose .
'
