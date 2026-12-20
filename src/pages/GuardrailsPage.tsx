import { useCallback, useEffect, useReducer, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { FacetsResponse, ForsetiApi, GuardrailListItem } from "../api/client.ts";
import { AppLink } from "../components/AppLink.tsx";
import { translateError } from "../i18n/index.ts";
import {
  guardrailsReducer,
  parseGuardrailsQuery,
  serializeGuardrailsQuery,
  type DeprecatedFilter,
  type FacetKey,
} from "../state/reducer.ts";
import { mergeCursorPage, useAsyncData, useCursorLoadMore } from "../state/useAsyncData.ts";

function FacetList({
  title,
  facetKey,
  buckets,
  selected,
  labels,
  onToggle,
}: {
  readonly title: string;
  readonly facetKey: FacetKey;
  readonly buckets: readonly { readonly value: string; readonly count: number }[];
  readonly selected: string | null;
  readonly labels?: ReadonlyMap<string, string>;
  readonly onToggle: (key: FacetKey, value: string) => void;
}): ReactNode {
  return (
    <div className="facet-group" data-testid={`facet-group-${facetKey}`}>
      <h3>{title}</h3>
      {buckets.map((bucket) => (
        <button
          key={bucket.value}
          type="button"
          aria-pressed={selected === bucket.value}
          className={selected === bucket.value ? "facet-btn selected" : "facet-btn"}
          data-testid={`facet-${facetKey}-${bucket.value}`}
          onClick={() => {
            onToggle(facetKey, bucket.value);
          }}
        >
          <span>{labels?.get(bucket.value) ?? bucket.value}</span>
          <span>{bucket.count}</span>
        </button>
      ))}
    </div>
  );
}

function GuardrailCard({
  item,
  packLabels,
  categoryLabels,
  onNavigate,
}: {
  readonly item: GuardrailListItem;
  readonly packLabels: ReadonlyMap<string, string>;
  readonly categoryLabels: ReadonlyMap<string, string>;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const href = `/guardrails/${encodeURIComponent(item.gid)}?version=${encodeURIComponent(item.version_tag)}`;
  return (
    <article className="card" data-testid={`guardrail-card-${item.gid}`}>
      <div>
        <AppLink
          href={href}
          className="gid"
          data-testid={`guardrail-link-${item.gid}`}
          onNavigate={onNavigate}
        >
          {item.gid}
        </AppLink>
        <span className="badge">{packLabels.get(item.pack_dir) ?? item.pack_dir}</span>
        <span className="badge">{item.kind}</span>
        <span className="badge">{categoryLabels.get(item.category) ?? item.category}</span>
        {item.languages.map((lang) => (
          <span key={lang} className="badge">
            {lang}
          </span>
        ))}
        {item.deprecated ? (
          <span className="badge badge-warn">{t("guardrails.deprecatedBadge")}</span>
        ) : null}
      </div>
      <p className="muted">{item.section}</p>
      <p>{item.text}</p>
    </article>
  );
}

function toDeprecatedFilter(value: string): DeprecatedFilter {
  if (value === "active" || value === "deprecated") {
    return value;
  }
  return "all";
}

function GuardrailsResults({
  loading,
  loadingMore,
  items,
  total,
  nextCursor,
  packLabels,
  categoryLabels,
  onNavigate,
  onLoadMore,
}: {
  readonly loading: boolean;
  readonly loadingMore: boolean;
  readonly items: readonly GuardrailListItem[];
  readonly total: number | null;
  readonly nextCursor: string | null;
  readonly packLabels: ReadonlyMap<string, string>;
  readonly categoryLabels: ReadonlyMap<string, string>;
  readonly onNavigate: (path: string) => void;
  readonly onLoadMore: (cursor: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <div data-testid="guardrails-results">
      {total !== null ? (
        <p className="muted" data-testid="guardrails-total">
          {t("guardrails.totalCount", { shown: items.length, total })}
        </p>
      ) : null}
      {loading ? (
        <p role="status" aria-live="polite" data-testid="guardrails-loading">
          {t("app.loading")}
        </p>
      ) : null}
      {!loading && items.length === 0 ? (
        <p className="card" data-testid="guardrails-empty">
          {t("guardrails.empty")}
        </p>
      ) : null}
      {items.map((item) => (
        <GuardrailCard
          key={item.id}
          item={item}
          packLabels={packLabels}
          categoryLabels={categoryLabels}
          onNavigate={onNavigate}
        />
      ))}
      {nextCursor !== null ? (
        <button
          type="button"
          data-testid="load-more"
          disabled={loadingMore}
          onClick={() => {
            onLoadMore(nextCursor);
          }}
        >
          {loadingMore ? t("guardrails.loadingMore") : t("guardrails.loadMore")}
        </button>
      ) : null}
    </div>
  );
}

function FacetSidebar({
  facets,
  selected,
  hasActiveFilters,
  packLabels,
  categoryLabels,
  facetsOpen,
  onToggleOpen,
  onClear,
  onToggle,
}: {
  readonly facets: FacetsResponse | null;
  readonly selected: {
    readonly kind: string | null;
    readonly pack: string | null;
    readonly language: string | null;
    readonly category: string | null;
  };
  readonly hasActiveFilters: boolean;
  readonly packLabels: ReadonlyMap<string, string>;
  readonly categoryLabels: ReadonlyMap<string, string>;
  readonly facetsOpen: boolean;
  readonly onToggleOpen: () => void;
  readonly onClear: () => void;
  readonly onToggle: (key: FacetKey, value: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <aside className="card" data-testid="facets-sidebar">
      <button
        type="button"
        className="facets-toggle"
        aria-expanded={facetsOpen}
        data-testid="facets-toggle"
        onClick={onToggleOpen}
      >
        {t("guardrails.facets.toggle")}
      </button>
      <div className={facetsOpen ? "facets-panel" : "facets-panel collapsed"}>
        <button
          type="button"
          data-testid="clear-filters"
          disabled={!hasActiveFilters}
          onClick={onClear}
        >
          {t("guardrails.facets.clear")}
        </button>
        {facets !== null ? (
          <>
            <FacetList
              title={t("guardrails.facets.kind")}
              facetKey="kind"
              buckets={facets.kinds}
              selected={selected.kind}
              onToggle={onToggle}
            />
            <FacetList
              title={t("guardrails.facets.pack")}
              facetKey="pack"
              buckets={facets.packs}
              selected={selected.pack}
              labels={packLabels}
              onToggle={onToggle}
            />
            <FacetList
              title={t("guardrails.facets.language")}
              facetKey="language"
              buckets={facets.languages}
              selected={selected.language}
              onToggle={onToggle}
            />
            <FacetList
              title={t("guardrails.facets.category")}
              facetKey="category"
              buckets={facets.categories}
              selected={selected.category}
              labels={categoryLabels}
              onToggle={onToggle}
            />
          </>
        ) : null}
      </div>
    </aside>
  );
}

function GuardrailsControls({
  q,
  version,
  deprecated,
  versions,
  onQuery,
  onVersion,
  onDeprecated,
}: {
  readonly q: string;
  readonly version: string | null;
  readonly deprecated: DeprecatedFilter;
  readonly versions: readonly { readonly id: number; readonly tag: string }[];
  readonly onQuery: (value: string) => void;
  readonly onVersion: (value: string | null) => void;
  readonly onDeprecated: (value: DeprecatedFilter) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <div className="controls-row">
      <div className="field field-grow">
        <label htmlFor="guardrails-search">{t("guardrails.searchLabel")}</label>
        <input
          id="guardrails-search"
          type="search"
          data-testid="search-input"
          placeholder={t("guardrails.searchPlaceholder")}
          value={q}
          onChange={(e) => {
            onQuery(e.target.value);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="guardrails-version">{t("guardrails.versionLabel")}</label>
        <select
          id="guardrails-version"
          data-testid="version-select"
          value={version ?? ""}
          onChange={(e) => {
            onVersion(e.target.value === "" ? null : e.target.value);
          }}
        >
          <option value="">{t("guardrails.facets.allOption")}</option>
          {versions.map((ver) => (
            <option key={ver.id} value={ver.tag}>
              {ver.tag}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="guardrails-deprecated">{t("guardrails.deprecatedLabel")}</label>
        <select
          id="guardrails-deprecated"
          data-testid="deprecated-select"
          value={deprecated}
          onChange={(e) => {
            onDeprecated(toDeprecatedFilter(e.target.value));
          }}
        >
          <option value="all">{t("guardrails.deprecatedAll")}</option>
          <option value="active">{t("guardrails.deprecatedActive")}</option>
          <option value="deprecated">{t("guardrails.deprecatedOnly")}</option>
        </select>
      </div>
    </div>
  );
}

function FilterChips({
  chips,
}: {
  readonly chips: readonly { readonly id: string; readonly label: string; readonly onRemove: () => void }[];
}): ReactNode {
  const { t } = useTranslation();
  if (chips.length === 0) {
    return null;
  }
  return (
    <div className="filter-chips" data-testid="filter-chips">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          className="chip"
          data-testid={`chip-${chip.id}`}
          aria-label={t("guardrails.removeChip", { label: chip.label })}
          onClick={chip.onRemove}
        >
          <span>{chip.label}</span>
          <span aria-hidden="true">×</span>
        </button>
      ))}
    </div>
  );
}

function buildActiveChips(
  filters: {
    readonly pack: string | null;
    readonly kind: string | null;
    readonly language: string | null;
    readonly category: string | null;
  },
  onRemoveFacet: (key: FacetKey, value: string) => void,
): readonly { readonly id: string; readonly label: string; readonly onRemove: () => void }[] {
  const keys: readonly FacetKey[] = ["pack", "kind", "language", "category"];
  const chips: { readonly id: string; readonly label: string; readonly onRemove: () => void }[] = [];
  for (const key of keys) {
    const val = filters[key];
    if (val !== null) {
      chips.push({
        id: `${key}-${val}`,
        label: val,
        onRemove: () => {
          onRemoveFacet(key, val);
        },
      });
    }
  }
  return chips;
}

function useGuardrailsUrlSync(
  q: string,
  pack: string | null,
  kind: string | null,
  language: string | null,
  category: string | null,
  version: string | null,
  deprecated: DeprecatedFilter,
  onSyncUrl: (search: string) => void,
): void {
  useEffect(() => {
    onSyncUrl(
      serializeGuardrailsQuery({
        q,
        pack,
        kind,
        language,
        category,
        version,
        deprecated,
        cursor: null,
        seenCursors: [],
      }),
    );
  }, [q, pack, kind, language, category, version, deprecated, onSyncUrl]);
}

function extractGuardrailsMeta(
  data: { readonly page: { readonly items: readonly GuardrailListItem[]; readonly next_cursor: string | null; readonly total: number }; readonly facets: FacetsResponse } | null,
  versions: readonly { readonly id: number; readonly tag: string }[] | null,
) {
  return {
    initialItems: data?.page.items,
    initialCursor: data?.page.next_cursor,
    total: data?.page.total ?? null,
    facets: data?.facets ?? null,
    versions: versions ?? [],
  };
}

function useGuardrailLabels(api: ForsetiApi, version: string | null) {
  const loadMeta = useCallback(async () => {
    const [packs, categories] = await Promise.all([
      api.listPacks(version).catch(() => []),
      api.listCategories(version).catch(() => []),
    ]);
    return {
      packLabels: new Map(packs.map((p) => [p.dir, p.title])),
      categoryLabels: new Map(categories.map((c) => [c.token, c.label])),
    };
  }, [api, version]);
  const labelsRes = useAsyncData(loadMeta);
  return {
    packLabels: labelsRes.data?.packLabels ?? new Map<string, string>(),
    categoryLabels: labelsRes.data?.categoryLabels ?? new Map<string, string>(),
  };
}

/** Searchable, faceted, cursor-paginated `/guardrails` catalog browser. */
export function GuardrailsPage({
  api,
  initialSearch,
  debounceMs = 150,
  onNavigate,
  onSyncUrl,
}: {
  readonly api: ForsetiApi;
  readonly initialSearch: string;
  readonly debounceMs?: number;
  readonly onNavigate: (path: string) => void;
  readonly onSyncUrl: (search: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(guardrailsReducer, initialSearch, parseGuardrailsQuery);
  const [debouncedQ, setDebouncedQ] = useState(state.q);
  const [facetsOpen, setFacetsOpen] = useState(false);
  const { pack, kind, language, category, version, deprecated } = state;

  useEffect(() => {
    const parsed = parseGuardrailsQuery(initialSearch);
    dispatch({ type: "sync", search: initialSearch });
    setDebouncedQ(parsed.q);
  }, [initialSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(state.q);
    }, debounceMs);
    return () => {
      clearTimeout(timer);
    };
  }, [state.q, debounceMs]);

  useGuardrailsUrlSync(debouncedQ, pack, kind, language, category, version, deprecated, onSyncUrl);

  const loadVersions = useCallback(() => api.listVersions(), [api]);
  const versionsRes = useAsyncData(loadVersions);
  const { packLabels, categoryLabels } = useGuardrailLabels(api, version);

  const loadPage = useCallback(async () => {
    const [page, facets] = await Promise.all([
      api.searchGuardrails({ q: debouncedQ, pack, kind, language, category, version, deprecated, cursor: null }),
      api.getFacets({ version, q: debouncedQ, pack, kind, language, category, deprecated }),
    ]);
    return { page, facets };
  }, [api, debouncedQ, pack, kind, language, category, version, deprecated]);
  const pageRes = useAsyncData(loadPage);
  const pager = useCursorLoadMore(
    loadPage,
    state.seenCursors,
    (cursor) =>
      api.searchGuardrails({ q: debouncedQ, pack, kind, language, category, version, deprecated, cursor }),
    (cursor) => {
      dispatch({ type: "advanceCursor", nextCursor: cursor });
    },
  );

  const meta = extractGuardrailsMeta(pageRes.data, versionsRes.data);
  const merged = mergeCursorPage(
    meta.initialItems,
    meta.initialCursor,
    pager.extraItems,
    pager.extraCursor,
    pageRes.errorCode,
    pager.loadMoreError,
  );
  const activeChips = buildActiveChips(
    { pack, kind, language, category },
    (facetKey, value) => {
      dispatch({ type: "toggleFacet", key: facetKey, value });
    },
  );

  return (
    <section>
      <h1 data-testid="guardrails-heading">{t("guardrails.title")}</h1>
      <GuardrailsControls
        q={state.q}
        version={version}
        deprecated={deprecated}
        versions={meta.versions}
        onQuery={(value) => {
          dispatch({ type: "setQuery", value });
        }}
        onVersion={(value) => {
          dispatch({ type: "setVersion", value });
        }}
        onDeprecated={(value) => {
          dispatch({ type: "setDeprecated", value });
        }}
      />
      <FilterChips chips={activeChips} />
      {merged.errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="guardrails-error">
          {translateError(merged.errorCode)}
        </div>
      ) : null}
      <div className="grid-sidebar">
        <FacetSidebar
          facets={meta.facets}
          selected={{ kind, pack, language, category }}
          hasActiveFilters={activeChips.length > 0 || state.q !== "" || deprecated !== "all"}
          packLabels={packLabels}
          categoryLabels={categoryLabels}
          facetsOpen={facetsOpen}
          onToggleOpen={() => {
            setFacetsOpen((open) => !open);
          }}
          onClear={() => {
            dispatch({ type: "clearFilters" });
          }}
          onToggle={(facetKey, value) => {
            dispatch({ type: "toggleFacet", key: facetKey, value });
          }}
        />
        <GuardrailsResults
          loading={pageRes.loading}
          loadingMore={pager.loadingMore}
          items={merged.items}
          total={meta.total}
          nextCursor={merged.nextCursor}
          packLabels={packLabels}
          categoryLabels={categoryLabels}
          onNavigate={onNavigate}
          onLoadMore={(cursor) => {
            void pager.loadMore(cursor);
          }}
        />
      </div>
    </section>
  );
}
