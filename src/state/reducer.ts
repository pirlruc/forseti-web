/** Pure UI state model for Forseti routing, filters, pagination, and deviation tabs. */

import type {
  AppRoute,
  DeprecatedFilter,
  DeviationSort,
  DeviationsAction,
  DeviationsState,
  DeviationTab,
  FacetKey,
  GuardrailsAction,
  GuardrailsState,
} from "./types.ts";

export type {
  AppRoute,
  DeprecatedFilter,
  DeviationSort,
  DeviationsAction,
  DeviationsState,
  DeviationTab,
  FacetKey,
  GuardrailsAction,
  GuardrailsState,
};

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
  repo: "",
  gid: "",
  sort: "",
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
  if (action.type === "sync") {
    return parseGuardrailsQuery(action.search);
  }
  const paged = resolveNextCursor(state.cursor, state.seenCursors, action.nextCursor);
  return { ...state, ...paged };
}

function resetDevPagination(state: DeviationsState, patch: Partial<DeviationsState>): DeviationsState {
  return { ...state, ...patch, cursor: null, seenCursors: [] };
}

/** Pure reducer for `/deviations` tab, filters, sort, and cursor state. */
export function deviationsReducer(
  state: DeviationsState,
  action: DeviationsAction,
): DeviationsState {
  if (action.type === "setTab") {
    return resetDevPagination(state, { tab: action.tab });
  }
  if (action.type === "setFinding") {
    return resetDevPagination(state, { finding: action.finding });
  }
  if (action.type === "setRepo") {
    return resetDevPagination(state, { repo: action.value });
  }
  if (action.type === "setGid") {
    return resetDevPagination(state, { gid: action.value });
  }
  if (action.type === "setSort") {
    return resetDevPagination(state, { sort: action.value });
  }
  if (action.type === "sync") {
    return parseDeviationsQuery(action.search);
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

function parseDeviationTab(raw: string | null): DeviationTab {
  if (raw === "review_expired" || raw === "review_due_30d") {
    return raw;
  }
  return "all";
}

function parseDeviationSort(raw: string | null): DeviationSort {
  if (raw === "review_asc" || raw === "review_desc") {
    return raw;
  }
  return "";
}

/** Parse `/deviations` URL search params into a filter state snapshot. */
export function parseDeviationsQuery(search: string): DeviationsState {
  const params = new URLSearchParams(search);
  return {
    tab: parseDeviationTab(params.get("tab")),
    finding: readOptionalParam(params, "finding"),
    repo: params.get("repo") ?? "",
    gid: params.get("gid") ?? "",
    sort: parseDeviationSort(params.get("sort")),
    cursor: null,
    seenCursors: [],
  };
}

/** Serialize deviations filter state into a shareable URL query string. */
export function serializeDeviationsQuery(state: DeviationsState): string {
  const params = new URLSearchParams();
  if (state.tab !== "all") {
    params.set("tab", state.tab);
  }
  setOptionalParam(params, "finding", state.finding);
  setOptionalParam(params, "repo", state.repo);
  setOptionalParam(params, "gid", state.gid);
  setOptionalParam(params, "sort", state.sort === "" ? null : state.sort);
  const encoded = params.toString();
  return encoded === "" ? "" : `?${encoded}`;
}

/** Compute the `review_after`, `review_before`, and `finding` API parameters for a deviation tab. */
export function deviationQueryForState(
  state: DeviationsState,
  today: Date,
): {
  readonly finding: string | null;
  readonly review_after: string | null;
  readonly review_before: string | null;
} {
  if (state.tab === "review_expired") {
    return {
      finding: state.finding ?? "review_expired",
      review_after: null,
      review_before: formatIsoDate(today),
    };
  }
  if (state.tab === "review_due_30d") {
    const due = new Date(today.getTime() + 30 * 86_400_000);
    return {
      finding: state.finding,
      review_after: formatIsoDate(today),
      review_before: formatIsoDate(due),
    };
  }
  return { finding: state.finding, review_after: null, review_before: null };
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function parseRepoPath(segments: readonly string[]): AppRoute {
  const owner = segments[1];
  const name = segments[2];
  if (segments.length === 3 && owner !== undefined && name !== undefined) {
    return {
      page: "repoDetail",
      owner: safeDecode(owner),
      name: safeDecode(name),
    };
  }
  return { page: "repos" };
}

function parseGuardrailDetailPath(segments: readonly string[], search: string): AppRoute {
  const gid = segments[1];
  if (segments.length === 2 && gid !== undefined) {
    const version = readOptionalParam(new URLSearchParams(search), "version");
    return { page: "guardrailDetail", gid: safeDecode(gid), version };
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
