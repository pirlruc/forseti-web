import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const SEGMENT_RE = /^[A-Za-z0-9_.-]+$/;

// "." and ".." would move the URL out of the release folder.
function isSegment(value) {
  return typeof value === "string" && SEGMENT_RE.test(value) && !/^\.+$/.test(value);
}

function isRepo(value) {
  const parts = typeof value === "string" ? value.split("/") : [];
  return parts.length === 2 && parts.every(isSegment);
}

const lock = JSON.parse(readFileSync("api.lock", "utf8"));
if (!isRepo(lock.repo) || !isSegment(lock.tag) || !isSegment(lock.spec_asset)) {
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
