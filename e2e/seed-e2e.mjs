/** Seed synthetic catalog index and two OIDC tag reports into a running E2E stack. */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const API_URL = process.env.FORSETI_E2E_URL ?? "http://127.0.0.1:8090";
const JWKS_URL = process.env.FORSETI_JWKS_MINT_URL ?? "http://127.0.0.1:9099/mint";
const ADMIN_USER = process.env.FORSETI_E2E_USER ?? "admin";
const ADMIN_PASS = process.env.FORSETI_E2E_PASS ?? "forseti-e2e-password-123";

function extractCookie(setCookies, name) {
  for (const header of setCookies) {
    const pair = header.split(";")[0] ?? "";
    const eq = pair.indexOf("=");
    if (eq !== -1 && pair.slice(0, eq).trim() === name) {
      return pair.slice(eq + 1).trim();
    }
  }
  return null;
}

async function loginAdmin() {
  const res = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: ADMIN_USER, password: ADMIN_PASS }),
  });
  if (!res.ok) {
    throw new Error(`admin login failed: HTTP ${String(res.status)} ${await res.text()}`);
  }
  const cookies = res.headers.getSetCookie();
  const session = extractCookie(cookies, "forseti_session");
  const csrf = extractCookie(cookies, "forseti_csrf");
  if (session === null || csrf === null) {
    throw new Error("missing session or csrf cookie from login");
  }
  return { cookieHeader: `forseti_session=${session}; forseti_csrf=${csrf}`, csrf };
}

async function uploadSyntheticIndex(auth) {
  const raw = readFileSync("e2e/fixtures/synthetic_index.json");
  const form = new FormData();
  form.append("file", new Blob([raw], { type: "application/json" }), "synthetic_index.json");
  const res = await fetch(`${API_URL}/api/v1/admin/guardrail-versions`, {
    method: "POST",
    headers: {
      cookie: auth.cookieHeader,
      "x-csrf-token": auth.csrf,
    },
    body: form,
  });
  if (!res.ok) {
    throw new Error(`index import failed: HTTP ${String(res.status)} ${await res.text()}`);
  }
}

async function postReport(tag, sha, deviations) {
  const mintRes = await fetch(JWKS_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      aud: API_URL,
      repository: "pirlruc/demo-consumer",
      repository_id: "555001",
      ref: `refs/tags/${tag}`,
      ref_type: "tag",
      sha,
    }),
  });
  if (!mintRes.ok) {
    throw new Error(`mint failed: HTTP ${String(mintRes.status)}`);
  }
  const { token } = await mintRes.json();
  const payload = {
    schema_version: 1,
    generator: "forseti-e2e-seed@0.1.0",
    guardrails: {
      commit: "1111111111111111111111111111111111111111",
      path: "docs/guardrails",
    },
    deviations,
    deviations_file_sha256: createHash("sha256")
      .update(JSON.stringify(deviations))
      .digest("hex"),
  };
  const res = await fetch(`${API_URL}/api/v1/reports`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`report ingest ${tag} failed: HTTP ${String(res.status)} ${await res.text()}`);
  }
  process.stdout.write(`seeded ${tag}: HTTP ${String(res.status)} ${await res.text()}\n`);
}

function relativeIsoDate(daysOffset) {
  return new Date(Date.now() + daysOffset * 86_400_000).toISOString().slice(0, 10);
}

const dueSoonReview = relativeIsoDate(5);
const futureReview = relativeIsoDate(180);

const auth = await loginAdmin();
await uploadSyntheticIndex(auth);
await postReport("v0.1.0", "a".repeat(40), [
  {
    id: "PY-TEST-002",
    key: "branch_coverage",
    org_default: 95,
    repo_value: 90,
    why: "Synthetic E2E v0.1.0 deviation",
    owner: "pirlruc",
    epic: "DEMO-001",
    approved_by: "Engineering Lead",
    review: dueSoonReview,
  },
]);
await postReport("v0.2.0", "b".repeat(40), [
  {
    id: "PY-TEST-002",
    key: "branch_coverage",
    org_default: 95,
    repo_value: 92,
    why: "Synthetic E2E v0.2.0 updated deviation",
    owner: "pirlruc",
    epic: "DEMO-001",
    approved_by: "Engineering Lead",
    review: dueSoonReview,
  },
  {
    id: "DOC-TEST-001",
    key: "image_max_size_mb",
    org_default: 300,
    repo_value: 320,
    why: "Synthetic E2E v0.2.0 added deviation",
    owner: "pirlruc",
    epic: "DEMO-002",
    approved_by: "Engineering Lead",
    review: futureReview,
  },
]);
