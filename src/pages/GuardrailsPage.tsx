import { useCallback, useEffect, useReducer, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { FacetsResponse, ForsetiApi, GuardrailListItem } from "../api/client.ts";
import { translateError } from "../i18n/index.ts";
import {
  guardrailsReducer,
  parseGuardrailsQuery,
  resolveNextCursor,
  serializeGuardrailsQuery,
  type DeprecatedFilter,
  type FacetKey,
} from "../state/reducer.ts";
import { errorCodeOf, mergeCursorPage, useAsyncData } from "../state/useAsyncData.ts";

function FacetList({
  title,
  facetKey,
  buckets,
  selected,
  onToggle,
}: {
  readonly title: string;
  readonly facetKey: FacetKey;
  readonly buckets: readonly { readonly value: string; readonly count: number }[];
  readonly selected: string | null;
  readonly onToggle: (key: FacetKey, value: string) => void;
}): ReactNode {
  return (
    <div className="facet-group" data-testid={`facet-group-${facetKey}`}>
      <h3>{title}</h3>
      {buckets.map((bucket) => (
        <button
          key={bucket.value}
          type="button"
          className={selected === bucket.value ? "facet-btn selected" : "facet-btn"}
          data-testid={`facet-${facetKey}-${bucket.value}`}
          onClick={() => {
            onToggle(facetKey, bucket.value);
          }}
        >
          <span>{bucket.value}</span>
          <span>{bucket.count}</span>
        </button>
      ))}
    </div>
  );
}

function GuardrailCard({
  item,
  onNavigate,
}: {
  readonly item: GuardrailListItem;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const href = `/guardrails/${encodeURIComponent(item.gid)}?version=${encodeURIComponent(item.version_tag)}`;
  return (
    <article className="card" data-testid={`guardrail-card-${item.gid}`}>
      <div>
        <a
          href={href}
          className="gid"
          data-testid={`guardrail-link-${item.gid}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(href);
          }}
        >
          {item.gid}
        </a>
        <span className="badge">{item.pack_dir}</span>
        <span className="badge">{item.kind}</span>
        <span className="badge">{item.category}</span>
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
  items,
  nextCursor,
  onNavigate,
  onLoadMore,
}: {
  readonly loading: boolean;
  readonly items: readonly GuardrailListItem[];
  readonly nextCursor: string | null;
  readonly onNavigate: (path: string) => void;
  readonly onLoadMore: (cursor: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <div data-testid="guardrails-results">
      {loading ? <p data-testid="guardrails-loading">{t("app.loading")}</p> : null}
      {!loading && items.length === 0 ? (
        <p className="card" data-testid="guardrails-empty">
          {t("guardrails.empty")}
        </p>
      ) : null}
      {items.map((item) => (
        <GuardrailCard key={item.id} item={item} onNavigate={onNavigate} />
      ))}
      {nextCursor !== null ? (
        <button
          type="button"
          data-testid="load-more"
          onClick={() => {
            onLoadMore(nextCursor);
          }}
        >
          {t("guardrails.loadMore")}
        </button>
      ) : null}
    </div>
  );
}

function FacetSidebar({
  facets,
  selected,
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
  readonly onClear: () => void;
  readonly onToggle: (key: FacetKey, value: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <aside className="card" data-testid="facets-sidebar">
      <button type="button" data-testid="clear-filters" onClick={onClear}>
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
            onToggle={onToggle}
          />
        </>
      ) : null}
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
  const [extraItems, setExtraItems] = useState<readonly GuardrailListItem[]>([]);
  const [extraCursor, setExtraCursor] = useState<string | null | undefined>(undefined);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const { pack, kind, language, category, version, deprecated } = state;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(state.q);
    }, debounceMs);
    return () => {
      clearTimeout(timer);
    };
  }, [state.q, debounceMs]);

  useEffect(() => {
    onSyncUrl(
      serializeGuardrailsQuery({
        q: debouncedQ,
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
  }, [debouncedQ, pack, kind, language, category, version, deprecated, onSyncUrl]);

  const loadVersions = useCallback(() => api.listVersions(), [api]);
  const versionsRes = useAsyncData(loadVersions);
  const loadPage = useCallback(async () => {
    const [page, facets] = await Promise.all([
      api.searchGuardrails({ q: debouncedQ, pack, kind, language, category, version, deprecated, cursor: null }),
      api.getFacets({ version, q: debouncedQ }),
    ]);
    return { page, facets };
  }, [api, debouncedQ, pack, kind, language, category, version, deprecated]);
  const pageRes = useAsyncData(loadPage);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(undefined);
    setLoadMoreError(null);
  }, [loadPage]);

  async function handleLoadMore(cursor: string): Promise<void> {
    try {
      const page = await api.searchGuardrails({
        q: debouncedQ,
        pack,
        kind,
        language,
        category,
        version,
        deprecated,
        cursor,
      });
      setExtraItems((prev) => [...prev, ...page.items]);
      const paged = resolveNextCursor(cursor, state.seenCursors, page.next_cursor);
      dispatch({ type: "advanceCursor", nextCursor: cursor });
      setExtraCursor(paged.cursor);
    } catch (err) {
      setLoadMoreError(errorCodeOf(err));
    }
  }

  const merged = mergeCursorPage(
    pageRes.data?.page.items,
    pageRes.data?.page.next_cursor,
    extraItems,
    extraCursor,
    pageRes.errorCode,
    loadMoreError,
  );
  const versions = versionsRes.data ?? [];
  const facets = pageRes.data?.facets ?? null;

  return (
    <section>
      <h1 data-testid="guardrails-heading">{t("guardrails.title")}</h1>
      <GuardrailsControls
        q={state.q}
        version={version}
        deprecated={deprecated}
        versions={versions}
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
      {merged.errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="guardrails-error">
          {translateError(merged.errorCode)}
        </div>
      ) : null}
      <div className="grid-sidebar">
        <FacetSidebar
          facets={facets}
          selected={{ kind, pack, language, category }}
          onClear={() => {
            dispatch({ type: "clearFilters" });
          }}
          onToggle={(facetKey, value) => {
            dispatch({ type: "toggleFacet", key: facetKey, value });
          }}
        />
        <GuardrailsResults
          loading={pageRes.loading}
          items={merged.items}
          nextCursor={merged.nextCursor}
          onNavigate={onNavigate}
          onLoadMore={(cursor) => void handleLoadMore(cursor)}
        />
      </div>
    </section>
  );
}
