import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { summaryDocument } from "./summary.ts";

void describe("summaryDocument", () => {
  void it("computes line, statement, and branch percentages from lcov", () => {
    const lcov = [
      "SF:src/a.ts",
      "DA:1,1",
      "DA:2,0",
      "DA:3,2",
      "BRDA:1,0,0,1",
      "BRDA:1,0,1,0",
      "BRDA:2,0,0,-",
      "end_of_record",
    ].join("\n");
    const doc = summaryDocument(lcov);
    assert.equal(doc.total.lines.pct, 66.67);
    assert.equal(doc.total.statements.pct, 66.67);
    assert.equal(doc.total.branches.pct, 33.33);
  });

  void it("returns 100 percent when an lcov document has no lines or branches", () => {
    const doc = summaryDocument("");
    assert.equal(doc.total.lines.pct, 100);
    assert.equal(doc.total.branches.pct, 100);
  });
});
