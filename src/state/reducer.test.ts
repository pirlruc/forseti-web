import assert from "node:assert/strict";
import { describe, it } from "node:test";

import fc from "fast-check";

import {
  deviationQueryForState,
  deviationsReducer,
  formatIsoDate,
  guardrailSourceUrl,
  guardrailsReducer,
  INITIAL_DEVIATIONS_STATE,
  INITIAL_GUARDRAILS_STATE,
  parseDeviationsQuery,
  parseGuardrailsQuery,
  parseRoute,
  resolveNextCursor,
  serializeDeviationsQuery,
  serializeGuardrailsQuery,
  type DeprecatedFilter,
  type FacetKey,
  type GuardrailsAction,
} from "./reducer.ts";

const facetKeyArb = fc.constantFrom<FacetKey>("kind", "pack", "language", "category");
const deprecatedArb = fc.constantFrom<DeprecatedFilter>("all", "active", "deprecated");
const tokenArb = fc.stringMatching(/^[a-z0-9_-]{1,16}$/);

const actionArb: fc.Arbitrary<GuardrailsAction> = fc.oneof(
  fc.record({ type: fc.constant("setQuery" as const), value: fc.string({ maxLength: 24 }) }),
  fc.record({
    type: fc.constant("setVersion" as const),
    value: fc.option(tokenArb, { nil: null }),
  }),
  fc.record({ type: fc.constant("setDeprecated" as const), value: deprecatedArb }),
  fc.record({
    type: fc.constant("toggleFacet" as const),
    key: facetKeyArb,
    value: tokenArb,
  }),
  fc.constant({ type: "clearFilters" as const }),
  fc.record({
    type: fc.constant("advanceCursor" as const),
    nextCursor: fc.option(tokenArb, { nil: null }),
  }),
);

void describe("guardrailsReducer and URL query properties (NODE-TEST-006 / APP-PAGE-001)", () => {
  void it("preserves filter round-trip through URL query serialization", () => {
    fc.assert(
      fc.property(
        fc.record({
          q: fc.stringMatching(/^[a-z0-9 _-]{0,20}$/),
          pack: fc.option(tokenArb, { nil: null }),
          kind: fc.option(tokenArb, { nil: null }),
          language: fc.option(tokenArb, { nil: null }),
          category: fc.option(tokenArb, { nil: null }),
          version: fc.option(tokenArb, { nil: null }),
          deprecated: deprecatedArb,
        }),
        (input) => {
          const state = { ...INITIAL_GUARDRAILS_STATE, ...input };
          const serialized = serializeGuardrailsQuery(state);
          const parsed = parseGuardrailsQuery(serialized);
          assert.equal(parsed.q, state.q.trim());
          assert.equal(parsed.pack, state.pack);
          assert.equal(parsed.kind, state.kind);
          assert.equal(parsed.language, state.language);
          assert.equal(parsed.category, state.category);
          assert.equal(parsed.version, state.version);
          assert.equal(parsed.deprecated, state.deprecated);
        },
      ),
    );
  });

  void it("stops cursor pagination whenever a server echoes a seen or empty cursor (APP-PAGE-001)", () => {
    fc.assert(
      fc.property(fc.array(tokenArb, { minLength: 1, maxLength: 12 }), (cursors) => {
        let state = INITIAL_GUARDRAILS_STATE;
        const unique = new Set<string>();
        for (const cursor of cursors) {
          const alreadySeen = unique.has(cursor);
          state = guardrailsReducer(state, { type: "advanceCursor", nextCursor: cursor });
          if (alreadySeen) {
            assert.equal(state.cursor, null);
          } else {
            assert.equal(state.cursor, cursor);
            unique.add(cursor);
          }
        }
        const stalled = resolveNextCursor(state.cursor, state.seenCursors, state.cursor);
        assert.equal(stalled.cursor, null);
        const empty = resolveNextCursor(state.cursor, state.seenCursors, "");
        assert.equal(empty.cursor, null);
      }),
    );
  });

  void it("resets pagination on any filter change and toggles facets idempotently", () => {
    fc.assert(
      fc.property(fc.array(actionArb, { maxLength: 30 }), (actions) => {
        let state = INITIAL_GUARDRAILS_STATE;
        for (const action of actions) {
          state = guardrailsReducer(state, action);
          if (action.type !== "advanceCursor") {
            assert.equal(state.cursor, null);
            assert.equal(state.seenCursors.length, 0);
          }
        }
        const selected = guardrailsReducer(state, {
          type: "toggleFacet",
          key: "language",
          value: "python",
        });
        const cleared = guardrailsReducer(selected, {
          type: "toggleFacet",
          key: "language",
          value: "python",
        });
        assert.equal(cleared.language, state.language === "python" ? "python" : null);
      }),
    );
  });
});

void describe("deviationsReducer, route parsing, and source URLs", () => {
  void it("computes review_before dates and resets pagination on tab/finding switches", () => {
    const today = new Date("2026-12-08T00:00:00Z");
    assert.equal(formatIsoDate(today), "2026-12-08");
    const paged = deviationsReducer(INITIAL_DEVIATIONS_STATE, {
      type: "advanceCursor",
      nextCursor: "c1",
    });
    assert.equal(paged.cursor, "c1");
    const expired = deviationsReducer(paged, { type: "setTab", tab: "review_expired" });
    assert.equal(expired.cursor, null);
    assert.deepEqual(deviationQueryForState(expired, today), {
      finding: "review_expired",
      review_after: null,
      review_before: "2026-12-08",
    });
    const due = deviationsReducer(expired, { type: "setTab", tab: "review_due_30d" });
    assert.deepEqual(deviationQueryForState(due, today), {
      finding: null,
      review_after: "2026-12-08",
      review_before: "2027-01-07",
    });
    const filtered = deviationsReducer(due, { type: "setFinding", finding: "missing_epic" });
    assert.equal(filtered.finding, "missing_epic");
    const withRepo = deviationsReducer(filtered, { type: "setRepo", value: "pirlruc/demo" });
    const withGid = deviationsReducer(withRepo, { type: "setGid", value: "PY-TEST-002" });
    const withSort = deviationsReducer(withGid, { type: "setSort", value: "review_asc" });
    const queryStr = serializeDeviationsQuery(withSort);
    assert.equal(
      queryStr,
      "?tab=review_due_30d&finding=missing_epic&repo=pirlruc%2Fdemo&gid=PY-TEST-002&sort=review_asc",
    );
    const synced = deviationsReducer(INITIAL_DEVIATIONS_STATE, { type: "sync", search: queryStr });
    assert.equal(synced.repo, "pirlruc/demo");
    assert.equal(synced.sort, "review_asc");
    assert.equal(serializeDeviationsQuery(INITIAL_DEVIATIONS_STATE), "");
    assert.equal(parseDeviationsQuery("?tab=review_expired&sort=review_desc").sort, "review_desc");
    assert.deepEqual(deviationQueryForState(INITIAL_DEVIATIONS_STATE, today), {
      finding: null,
      review_after: null,
      review_before: null,
    });
  });

  void it("parses all SPA routes and formats GitHub source permalinks", () => {
    assert.deepEqual(parseRoute("/login"), { page: "login" });
    assert.deepEqual(parseRoute("/guardrails"), { page: "guardrails" });
    assert.deepEqual(parseRoute("/"), { page: "guardrails" });
    assert.deepEqual(parseRoute("/guardrails/PY-TEST-002", "?version=1.21.0"), {
      page: "guardrailDetail",
      gid: "PY-TEST-002",
      version: "1.21.0",
    });
    assert.deepEqual(parseRoute("/repos"), { page: "repos" });
    assert.deepEqual(parseRoute("/repos/pirlruc/demo"), {
      page: "repoDetail",
      owner: "pirlruc",
      name: "demo",
    });
    assert.deepEqual(parseRoute("/repos/%E0%A4%A/demo"), {
      page: "repoDetail",
      owner: "%E0%A4%A",
      name: "demo",
    });
    assert.deepEqual(parseRoute("/deviations"), { page: "deviations" });
    assert.deepEqual(parseRoute("/admin/import"), { page: "adminImport" });
    assert.equal(
      guardrailSourceUrl("1.21.0", "/python/guardrails.md", 42),
      "https://github.com/pirlruc/guardrails/blob/1.21.0/python/guardrails.md#L42",
    );
  });
});
