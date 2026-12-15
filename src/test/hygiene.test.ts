import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

void describe("public repository synthetic fixture hygiene (A1)", () => {
  void it("pins e2e catalog fixtures strictly to synthetic placeholder versions", () => {
    const v1 = JSON.parse(readFileSync("e2e/fixtures/synthetic_index.json", "utf8")) as {
      readonly guardrails_version: string;
    };
    const v2 = JSON.parse(readFileSync("e2e/fixtures/synthetic_index_v2.json", "utf8")) as {
      readonly guardrails_version: string;
    };
    assert.equal(v1.guardrails_version, "0.0.0-synthetic");
    assert.equal(v2.guardrails_version, "0.0.1-synthetic");
  });

  void it("contains no banned exported catalog filename token in generated or source files", () => {
    const banned = ["guardrails", "index"].join("-");
    for (const file of [
      "src/generated/schema.ts",
      "src/i18n/en/common.json",
      "src/i18n/en/errors.json",
      "e2e/fixtures/synthetic_index.json",
    ]) {
      const content = readFileSync(file, "utf8");
      assert.equal(content.includes(banned), false, `${file} must not contain banned token`);
    }
  });
});
