import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const lock = JSON.parse(readFileSync("api.lock", "utf8"));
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
const specSource = localSpecPath !== "" ? localSpecPath : "/tmp/forseti-openapi.json";
if (localSpecPath === "") {
  writeFileSync(specSource, bytes);
}

const run = spawnSync(
  "npx",
  ["openapi-typescript", specSource, "-o", "src/generated/schema.ts"],
  { stdio: "inherit" },
);
process.exit(run.status ?? 1);
