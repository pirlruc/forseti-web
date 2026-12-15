/** Pure UI state model for Forseti routing, filters, pagination, and deviation tabs. */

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
  | { readonly type: "advanceCursor"; readonly nextCursor: string | null };

/** Deviation dashboard date filter tab. */
export type DeviationTab = "all" | "review_expired" | "review_due_30d";

/** Deviation dashboard filter and pagination state. */
export interface DeviationsState {
  readonly tab: DeviationTab;
  readonly finding: string | null;
  readonly cursor: string | null;
  readonly seenCursors: readonly string[];
}

/** Actions modifying deviation dashboard state. */
export type DeviationsAction =
  | { readonly type: "setTab"; readonly tab: DeviationTab }
  | { readonly type: "setFinding"; readonly finding: string | null }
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

/** Initial guardrails filter state. */
export const INITIAL_GUARDRAILS_STATE: GuardrailsState = {
  q: "",
  pack: null,
  kind: null,
  language: null,
  category: null,
  version: null,
  deprecated: "all",
  cursor: null,
  seenCursors: [],
};

/** Initial deviations dashboard state. */
export const INITIAL_DEVIATIONS_STATE: DeviationsState = {
  tab: "all",
  finding: null,
  cursor: null,
  seenCursors: [],
};

/** Enforce APP-PAGE-001: stop advancing when the cursor repeats or is empty. */
export function resolveNextCursor(
  current: string | null,
  seen: readonly string[],
  candidate: string | null,
): { readonly cursor: string | null; readonly seenCursors: readonly string[] } {
  if (candidate === null || candidate === "" || candidate === current || seen.includes(candidate)) {
    return { cursor: null, seenCursors: seen };
  }
  return { cursor: candidate, seenCursors: [...seen, candidate] };
}

function resetPagination(state: GuardrailsState, patch: Partial<GuardrailsState>): GuardrailsState {
  return { ...state, ...patch, cursor: null, seenCursors: [] };
}

function toggleFacetValue(state: GuardrailsState, key: FacetKey, value: string): GuardrailsState {
  const next = state[key] === value ? null : value;
  return resetPagination(state, { [key]: next });
}

/** Pure reducer for `/guardrails` filter and cursor state. */
export function guardrailsReducer(
  state: GuardrailsState,
  action: GuardrailsAction,
): GuardrailsState {
  if (action.type === "setQuery") {
    return resetPagination(state, { q: action.value });
  }
  if (action.type === "setVersion") {
    return resetPagination(state, { version: action.value });
  }
  if (action.type === "setDeprecated") {
    return resetPagination(state, { deprecated: action.value });
  }
  if (action.type === "toggleFacet") {
    return toggleFacetValue(state, action.key, action.value);
  }
  if (action.type === "clearFilters") {
    return { ...INITIAL_GUARDRAILS_STATE, version: state.version };
  }
  const paged = resolveNextCursor(state.cursor, state.seenCursors, action.nextCursor);
  return { ...state, ...paged };
}

/** Pure reducer for `/deviations` tab, finding filter, and cursor state. */
export function deviationsReducer(
  state: DeviationsState,
  action: DeviationsAction,
): DeviationsState {
  if (action.type === "setTab") {
    return { ...state, tab: action.tab, cursor: null, seenCursors: [] };
  }
  if (action.type === "setFinding") {
    return { ...state, finding: action.finding, cursor: null, seenCursors: [] };
  }
  const paged = resolveNextCursor(state.cursor, state.seenCursors, action.nextCursor);
  return { ...state, ...paged };
}

function readOptionalParam(params: URLSearchParams, key: string): string | null {
  const value = params.get(key);
  if (value === null || value.trim() === "") {
    return null;
  }
  return value.trim();
}

function parseDeprecatedParam(raw: string | null): DeprecatedFilter {
  if (raw === "true") {
    return "deprecated";
  }
  if (raw === "false") {
    return "active";
  }
  return "all";
}

/** Parse `/guardrails` URL search params into a filter state snapshot. */
export function parseGuardrailsQuery(search: string): GuardrailsState {
  const params = new URLSearchParams(search);
  return {
    q: params.get("q") ?? "",
    pack: readOptionalParam(params, "pack"),
    kind: readOptionalParam(params, "kind"),
    language: readOptionalParam(params, "language"),
    category: readOptionalParam(params, "category"),
    version: readOptionalParam(params, "version"),
    deprecated: parseDeprecatedParam(params.get("deprecated")),
    cursor: null,
    seenCursors: [],
  };
}

function setOptionalParam(params: URLSearchParams, key: string, value: string | null): void {
  if (value !== null && value.trim() !== "") {
    params.set(key, value.trim());
  }
}

/** Serialize guardrails filter state into a shareable URL query string. */
export function serializeGuardrailsQuery(state: GuardrailsState): string {
  const params = new URLSearchParams();
  setOptionalParam(params, "q", state.q);
  setOptionalParam(params, "pack", state.pack);
  setOptionalParam(params, "kind", state.kind);
  setOptionalParam(params, "language", state.language);
  setOptionalParam(params, "category", state.category);
  setOptionalParam(params, "version", state.version);
  if (state.deprecated === "deprecated") {
    params.set("deprecated", "true");
  } else if (state.deprecated === "active") {
    params.set("deprecated", "false");
  }
  const encoded = params.toString();
  return encoded === "" ? "" : `?${encoded}`;
}

/** Format a UTC Date as an ISO calendar date (`YYYY-MM-DD`). */
export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Compute the `review_before` and `finding` API parameters for a deviation tab. */
export function deviationQueryForState(
  state: DeviationsState,
  today: Date,
): { readonly finding: string | null; readonly review_before: string | null } {
  if (state.tab === "review_expired") {
    return { finding: state.finding ?? "review_expired", review_before: formatIsoDate(today) };
  }
  if (state.tab === "review_due_30d") {
    const due = new Date(today.getTime() + 30 * 86_400_000);
    return { finding: state.finding, review_before: formatIsoDate(due) };
  }
  return { finding: state.finding, review_before: null };
}

function parseRepoPath(segments: readonly string[]): AppRoute {
  const owner = segments[1];
  const name = segments[2];
  if (segments.length === 3 && owner !== undefined && name !== undefined) {
    return {
      page: "repoDetail",
      owner: decodeURIComponent(owner),
      name: decodeURIComponent(name),
    };
  }
  return { page: "repos" };
}

function parseGuardrailDetailPath(segments: readonly string[], search: string): AppRoute {
  const gid = segments[1];
  if (segments.length === 2 && gid !== undefined) {
    const version = readOptionalParam(new URLSearchParams(search), "version");
    return { page: "guardrailDetail", gid: decodeURIComponent(gid), version };
  }
  return { page: "guardrails" };
}

/** Parse a browser pathname and query string into a typed SPA route. */
export function parseRoute(pathname: string, search = ""): AppRoute {
  const segments = pathname.split("/").filter((part) => part !== "");
  const head = segments[0];
  if (head === "login") {
    return { page: "login" };
  }
  if (head === "repos") {
    return parseRepoPath(segments);
  }
  if (head === "deviations") {
    return { page: "deviations" };
  }
  if (head === "admin" && segments[1] === "import") {
    return { page: "adminImport" };
  }
  if (head === "guardrails") {
    return parseGuardrailDetailPath(segments, search);
  }
  return { page: "guardrails" };
}

/** Build the upstream GitHub blob permalink for a guardrail rule line. */
export function guardrailSourceUrl(
  versionTag: string,
  sourcePath: string,
  sourceLine: number,
): string {
  const cleanPath = sourcePath.replace(/^\/+/u, "");
  return `https://github.com/pirlruc/guardrails/blob/${encodeURIComponent(versionTag)}/${cleanPath}#L${String(sourceLine)}`;
}
