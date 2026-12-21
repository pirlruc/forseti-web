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

void describe("E2E image pin", () => {
  void it("defaults the API image to the digest in api.lock", () => {
    const { image } = JSON.parse(readFileSync("api.lock", "utf8")) as { readonly image: string };
    assert.match(image, /@sha256:[0-9a-f]{64}$/);
    assert.ok(readFileSync("e2e/Dockerfile.api", "utf8").includes(`ARG BASE_IMAGE=${image}\n`));
    assert.ok(readFileSync("compose.e2e.yaml", "utf8").includes(`\${FORSETI_API_IMAGE:-${image}}`));
  });
});
