import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
let tempDir = "";
try {
  let specSource = localSpecPath;
  if (specSource === "") {
    tempDir = mkdtempSync(join(tmpdir(), "forseti-openapi-"));
    specSource = join(tempDir, "openapi.json");
    writeFileSync(specSource, bytes);
  }
  const run = spawnSync(
    "npx",
    ["openapi-typescript", specSource, "-o", "src/generated/schema.ts"],
    { stdio: "inherit" },
  );
  process.exitCode = run.status ?? 1;
} finally {
  if (tempDir !== "") {
    rmSync(tempDir, { recursive: true, force: true });
  }
}
