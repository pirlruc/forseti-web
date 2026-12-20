import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const script = resolve("scripts/generate-api.mjs");
const valid = { repo: "owner/repo", tag: "v1.0.0", spec_asset: "openapi.json", spec_sha256: "0" };

function generateWith(lock: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), "forseti-lock-"));
  try {
    writeFileSync(join(dir, "spec.json"), "{}");
    writeFileSync(join(dir, "api.lock"), JSON.stringify(lock));
    const result = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
      env: { PATH: process.env.PATH, FORSETI_API_SPEC: "spec.json" }, // local spec, no network
    });
    assert.equal(result.status, 1);
    return result.stderr;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const invalid: [string, unknown][] = [
  ["parent owner", { ...valid, repo: "../repo" }],
  ["parent repo", { ...valid, repo: "owner/.." }],
  ["current repo", { ...valid, repo: "owner/." }],
  ["parent tag", { ...valid, tag: ".." }],
  ["parent asset", { ...valid, spec_asset: ".." }],
  ["list instead of text", { ...valid, repo: ["owner/repo"] }],
  ["query in tag", { ...valid, tag: "v1?x=1" }],
];

for (const [name, lock] of invalid) {
  void test(`api.lock is rejected when the path can leave the release: ${name}`, () => {
    assert.match(generateWith(lock), /api\.lock contains invalid/);
  });
}

void test("a normal api.lock passes the path check and reaches the hash check", () => {
  assert.match(generateWith(valid), /does not match api\.lock/);
});
