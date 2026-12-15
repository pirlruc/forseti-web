import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { flattenNamespace, i18nProblems, missingErrorCodes, pluralGaps, unusedKeys } from "./audit.ts";
import { API_ERROR_CODES } from "./errorCodes.ts";
import { ensureI18n, translateError } from "./index.ts";

void describe("i18n audit", () => {
  void it("flattens nested objects and rejects empty or non-string leaves", () => {
    const flat = flattenNamespace("common", { nav: { home: "Home" }, title: "Forseti" });
    assert.ok(Array.isArray(flat));
    assert.equal(flat.length, 2);
    assert.equal(flattenNamespace("common", { empty: "   " }), "common:empty is empty");
    assert.equal(flattenNamespace("common", { bad: 123 }), "common:bad is invalid");
    assert.equal(
      flattenNamespace("common", { nested: { bad: null } }),
      "common:nested.bad is invalid",
    );
  });

  void it("detects plural gaps, unused keys, and missing error codes", () => {
    const leaves = [
      { ns: "common", key: "used", value: "Used" },
      { ns: "common", key: "orphan_one", value: "One" },
      { ns: "common", key: "count_other", value: "Many" },
      { ns: "other", key: "qualified", value: "Qualified" },
      { ns: "other", key: "unused_key", value: "Unused" },
      { ns: "errors", key: "not_found", value: "Missing" },
    ];
    assert.deepEqual(pluralGaps(leaves), [
      "plural common:orphan_one",
      "plural common:count_other",
    ]);
    assert.deepEqual(unusedKeys(leaves, 't("used"); t("other:qualified");'), [
      "unused common:orphan_one",
      "unused common:count_other",
      "unused other:unused_key",
    ]);
    assert.deepEqual(missingErrorCodes(["not_found", "locked"], leaves), ["missing errors:locked"]);
    const all = i18nProblems({
      leaves,
      corpus: 't("used")',
      errorCodes: ["not_found", "locked"],
    });
    assert.ok(all.includes("missing errors:locked"));
  });

  void it("resolves every API error code and falls back for unknown codes", () => {
    ensureI18n();
    for (const code of API_ERROR_CODES) {
      assert.ok(translateError(code).length > 0);
    }
    assert.equal(translateError("unrecognized_code_xyz"), translateError("unknown"));
  });
});
