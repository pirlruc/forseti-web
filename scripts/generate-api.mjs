import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SEGMENT_RE = /^[A-Za-z0-9_.-]+$/;

const lock = JSON.parse(readFileSync("api.lock", "utf8"));
if (!REPO_RE.test(lock.repo) || !SEGMENT_RE.test(lock.tag) || !SEGMENT_RE.test(lock.spec_asset)) {
  process.stderr.write("api.lock contains invalid repo, tag, or spec_asset\n");
  process.exit(1);
}

const localSpecPath = process.env.FORSETI_API_SPEC ?? "";

async function loadSpecBytes() {
  if (localSpecPath !== "") {
    return readFileSync(localSpecPath);
  }
  const url = `https://github.com/${lock.repo}/releases/download/${lock.tag}/${lock.spec_asset}`;
  const res = await fetch(url);
  if (!res.ok) {
    process.stderr.write(`failed to fetch ${url}: HTTP ${String(res.status)}\n`);
    process.exit(1);
  }
  return Buffer.from(await res.arrayBuffer());
}

const bytes = await loadSpecBytes();
const actual = createHash("sha256").update(bytes).digest("hex");
if (actual !== lock.spec_sha256) {
  process.stderr.write(`openapi sha256 ${actual} does not match api.lock ${lock.spec_sha256}\n`);
  process.exit(1);
}

mkdirSync("src/generated", { recursive: true });
// The verified bytes go straight to the generator, so they cannot change in between.
const run = spawnSync("npx", ["openapi-typescript", "-o", "src/generated/schema.ts"], {
  input: bytes,
  stdio: ["pipe", "inherit", "inherit"],
});
process.exitCode = run.status ?? 1;
