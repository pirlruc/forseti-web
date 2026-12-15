/** One flattened translation entry. */
export interface Leaf {
  readonly ns: string;
  readonly key: string;
  readonly value: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stringLeaf(ns: string, prefix: string, value: string): readonly Leaf[] | string {
  if (value.trim() === "") {
    return `${ns}:${prefix} is empty`;
  }
  return [{ ns, key: prefix, value }];
}

function walkRecord(
  ns: string,
  value: Record<string, unknown>,
  prefix: string,
): readonly Leaf[] | string {
  const out: Leaf[] = [];
  for (const [childKey, child] of Object.entries(value)) {
    const next = prefix === "" ? childKey : `${prefix}.${childKey}`;
    const flat = walk(ns, child, next);
    if (typeof flat === "string") {
      return flat;
    }
    out.push(...flat);
  }
  return out;
}

function walk(ns: string, value: unknown, prefix: string): readonly Leaf[] | string {
  if (typeof value === "string") {
    return stringLeaf(ns, prefix, value);
  }
  if (!isRecord(value)) {
    return `${ns}:${prefix} is invalid`;
  }
  return walkRecord(ns, value, prefix);
}

/** Flatten one locale namespace JSON object to dotted leaf keys. */
export function flattenNamespace(ns: string, value: unknown): readonly Leaf[] | string {
  return walk(ns, value, "");
}

function leafId(leaf: Leaf): string {
  return `${leaf.ns}:${leaf.key}`;
}

function pluralMate(key: string): string | null {
  if (key.endsWith("_one")) {
    return `${key.slice(0, -"_one".length)}_other`;
  }
  if (key.endsWith("_other")) {
    return `${key.slice(0, -"_other".length)}_one`;
  }
  return null;
}

/** Detect plural keys missing their `_one` or `_other` counterpart. */
export function pluralGaps(leaves: readonly Leaf[]): readonly string[] {
  const have = new Set(leaves.map(leafId));
  const problems: string[] = [];
  for (const leaf of leaves) {
    const mate = pluralMate(leaf.key);
    if (mate !== null && !have.has(`${leaf.ns}:${mate}`)) {
      problems.push(`plural ${leafId(leaf)}`);
    }
  }
  return problems;
}

function mentioned(leaf: Leaf, corpus: string): boolean {
  if (leaf.ns === "errors") {
    return true;
  }
  const qualified = `${leaf.ns}:${leaf.key}`;
  if (corpus.includes(`"${qualified}"`) || corpus.includes(`'${qualified}'`)) {
    return true;
  }
  if (leaf.ns !== "common") {
    return false;
  }
  return corpus.includes(`"${leaf.key}"`) || corpus.includes(`'${leaf.key}'`);
}

/** Return non-error locale keys not referenced in the source corpus. */
export function unusedKeys(leaves: readonly Leaf[], corpus: string): readonly string[] {
  const problems: string[] = [];
  for (const leaf of leaves) {
    if (!mentioned(leaf, corpus)) {
      problems.push(`unused ${leafId(leaf)}`);
    }
  }
  return problems;
}

/** Return API error codes missing from the `errors` namespace. */
export function missingErrorCodes(
  codes: readonly string[],
  leaves: readonly Leaf[],
): readonly string[] {
  const have = new Set(leaves.filter((leaf) => leaf.ns === "errors").map((leaf) => leaf.key));
  const problems: string[] = [];
  for (const code of codes) {
    if (!have.has(code)) {
      problems.push(`missing errors:${code}`);
    }
  }
  return problems;
}

/** Run every catalog integrity check for the locale resource set. */
export function i18nProblems(input: {
  readonly leaves: readonly Leaf[];
  readonly corpus: string;
  readonly errorCodes: readonly string[];
}): readonly string[] {
  return [
    ...pluralGaps(input.leaves),
    ...unusedKeys(input.leaves, input.corpus),
    ...missingErrorCodes(input.errorCodes, input.leaves),
  ];
}
