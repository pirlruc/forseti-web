/** Deprecated status filter for the guardrails search view. */
export type DeprecatedFilter = "all" | "active" | "deprecated";

/** Facet filter keys supported on `/guardrails`. */
export type FacetKey = "kind" | "pack" | "language" | "category";

/** Guardrails catalog filter and pagination state. */
export interface GuardrailsState {
  readonly q: string;
  readonly pack: string | null;
  readonly kind: string | null;
  readonly language: string | null;
  readonly category: string | null;
  readonly version: string | null;
  readonly deprecated: DeprecatedFilter;
  readonly cursor: string | null;
  readonly seenCursors: readonly string[];
}

/** Actions modifying guardrails filter and cursor state. */
export type GuardrailsAction =
  | { readonly type: "setQuery"; readonly value: string }
  | { readonly type: "setVersion"; readonly value: string | null }
  | { readonly type: "setDeprecated"; readonly value: DeprecatedFilter }
  | { readonly type: "toggleFacet"; readonly key: FacetKey; readonly value: string }
  | { readonly type: "clearFilters" }
  | { readonly type: "sync"; readonly search: string }
  | { readonly type: "advanceCursor"; readonly nextCursor: string | null };

/** Deviation dashboard date filter tab. */
export type DeviationTab = "all" | "review_expired" | "review_due_30d";

/** Deviation dashboard sort order. */
export type DeviationSort = "" | "review_asc" | "review_desc";

/** Deviation dashboard filter and pagination state. */
export interface DeviationsState {
  readonly tab: DeviationTab;
  readonly finding: string | null;
  readonly repo: string;
  readonly gid: string;
  readonly sort: DeviationSort;
  readonly cursor: string | null;
  readonly seenCursors: readonly string[];
}

/** Actions modifying deviation dashboard state. */
export type DeviationsAction =
  | { readonly type: "setTab"; readonly tab: DeviationTab }
  | { readonly type: "setFinding"; readonly finding: string | null }
  | { readonly type: "setRepo"; readonly value: string }
  | { readonly type: "setGid"; readonly value: string }
  | { readonly type: "setSort"; readonly value: DeviationSort }
  | { readonly type: "sync"; readonly search: string }
  | { readonly type: "advanceCursor"; readonly nextCursor: string | null };

/** Parsed SPA client-side route. */
export type AppRoute =
  | { readonly page: "login" }
  | { readonly page: "guardrails" }
  | { readonly page: "guardrailDetail"; readonly gid: string; readonly version: string | null }
  | { readonly page: "repos" }
  | { readonly page: "repoDetail"; readonly owner: string; readonly name: string }
  | { readonly page: "deviations" }
  | { readonly page: "adminImport" };
