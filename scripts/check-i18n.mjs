import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { flattenNamespace, i18nProblems } from "../src/i18n/audit.ts";
import { API_ERROR_CODES } from "../src/i18n/errorCodes.ts";

function loadLocale(dir) {
  const leaves = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".json")) {
      continue;
    }
    const body = JSON.parse(readFileSync(join(dir, name), "utf8"));
    const flat = flattenNamespace(name.slice(0, -".json".length), body);
    if (typeof flat === "string") {
      process.stderr.write(`${flat}\n`);
      process.exit(1);
    }
    leaves.push(...flat);
  }
  return leaves;
}

function corpusOf(dir) {
  const parts = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "generated") {
        parts.push(corpusOf(path));
      }
    } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
      parts.push(readFileSync(path, "utf8"));
    }
  }
  return parts.join("\n");
}

const problems = i18nProblems({
  leaves: loadLocale("src/i18n/en"),
  corpus: corpusOf("src"),
  errorCodes: API_ERROR_CODES,
});
if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}
