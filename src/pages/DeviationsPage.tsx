import { useCallback, useEffect, useReducer, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { DeviationsPage as DeviationsResponse, ForsetiApi } from "../api/client.ts";
import { AppLink } from "../components/AppLink.tsx";
import { translateError, translateFinding } from "../i18n/index.ts";
import {
  deviationQueryForState,
  deviationsReducer,
  parseDeviationsQuery,
  serializeDeviationsQuery,
  type DeviationSort,
  type DeviationTab,
} from "../state/reducer.ts";
import { mergeCursorPage, useAsyncData, useCursorLoadMore } from "../state/useAsyncData.ts";

const FINDING_OPTIONS = [
  "unknown_id",
  "deprecated_id",
  "review_expired",
  "review_due_30d",
  "missing_epic",
  "threshold_mismatch",
] as const;

function tabClass(active: boolean): string {
  return active ? "tab-btn active" : "tab-btn";
}

function findingBadgeClass(finding: string): string {
  return finding === "review_due_30d" ? "badge badge-warn" : "badge badge-danger";
}

function DeviationsBody({
  loading,
  loadingMore,
  items,
  total,
  nextCursor,
  onNavigate,
  onLoadMore,
}: {
  readonly loading: boolean;
  readonly loadingMore: boolean;
  readonly items: readonly DeviationsResponse["items"][number][];
  readonly total: number | null;
  readonly nextCursor: string | null;
  readonly onNavigate: (path: string) => void;
  readonly onLoadMore: (cursor: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      {total !== null ? (
        <p className="muted" data-testid="deviations-total">
          {t("deviations.totalCount", { shown: items.length, total })}
        </p>
      ) : null}
      {loading ? (
        <p role="status" aria-live="polite" data-testid="deviations-loading">
          {t("app.loading")}
        </p>
      ) : null}
      {!loading && items.length === 0 ? (
        <p className="card" data-testid="deviations-empty">
          {t("deviations.empty")}
        </p>
      ) : null}
      {items.length > 0 ? (
        <div className="card table-scroll">
          <table className="data-table" data-testid="deviations-table">
            <thead>
              <tr>
                <th>{t("detail.columns.repo")}</th>
                <th>{t("detail.columns.tag")}</th>
                <th>{t("detail.columns.guardrail")}</th>
                <th>{t("detail.columns.key")}</th>
                <th>{t("detail.columns.defaultValue")}</th>
                <th>{t("detail.columns.value")}</th>
                <th>{t("detail.columns.why")}</th>
                <th>{t("detail.columns.owner")}</th>
                <th>{t("detail.columns.epic")}</th>
                <th>{t("detail.columns.review")}</th>
                <th>{t("detail.columns.findings")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const repoHref = `/repos/${item.repo_full_name}`;
                const ruleHref = `/guardrails/${encodeURIComponent(item.gid)}`;
                return (
                  <tr key={item.id} data-testid={`deviation-row-${String(item.id)}`}>
                    <td>
                      <AppLink href={repoHref} onNavigate={onNavigate}>
                        {item.repo_full_name}
                      </AppLink>
                    </td>
                    <td>{item.report_tag}</td>
                    <td>
                      <AppLink href={ruleHref} className="gid" onNavigate={onNavigate}>
                        {item.gid}
                      </AppLink>
                    </td>
                    <td>{item.key ?? ""}</td>
                    <td>{item.org_default ?? ""}</td>
                    <td>{item.repo_value ?? ""}</td>
                    <td>{item.why}</td>
                    <td>{item.owner}</td>
                    <td>{item.epic}</td>
                    <td>{item.review}</td>
                    <td>
                      {item.findings.map((finding) => (
                        <span key={finding} className={findingBadgeClass(finding)}>
                          {translateFinding(finding)}
                        </span>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {nextCursor !== null ? (
        <button
          type="button"
          data-testid="deviations-load-more"
          disabled={loadingMore}
          onClick={() => {
            onLoadMore(nextCursor);
          }}
        >
          {loadingMore ? t("deviations.loadingMore") : t("deviations.loadMore")}
        </button>
      ) : null}
    </>
  );
}

function toDeviationSort(value: string): DeviationSort {
  if (value === "review_asc" || value === "review_desc") {
    return value;
  }
  return "";
}

function DeviationsControls({
  tab,
  finding,
  repo,
  gid,
  sort,
  onSelectTab,
  onSelectFinding,
  onRepoChange,
  onGidChange,
  onSortChange,
}: {
  readonly tab: DeviationTab;
  readonly finding: string | null;
  readonly repo: string;
  readonly gid: string;
  readonly sort: DeviationSort;
  readonly onSelectTab: (nextTab: DeviationTab) => void;
  readonly onSelectFinding: (nextFinding: string | null) => void;
  readonly onRepoChange: (value: string) => void;
  readonly onGidChange: (value: string) => void;
  readonly onSortChange: (value: DeviationSort) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className={tabClass(tab === "all")}
          data-testid="tab-all"
          onClick={() => {
            onSelectTab("all");
          }}
        >
          {t("deviations.tabAll")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "review_expired"}
          className={tabClass(tab === "review_expired")}
          data-testid="tab-review-expired"
          onClick={() => {
            onSelectTab("review_expired");
          }}
        >
          {t("deviations.tabExpired")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "review_due_30d"}
          className={tabClass(tab === "review_due_30d")}
          data-testid="tab-review-due-30d"
          onClick={() => {
            onSelectTab("review_due_30d");
          }}
        >
          {t("deviations.tabDue30d")}
        </button>
      </div>
      <div className="controls-row">
        <div className="field">
          <label htmlFor="finding-select">{t("deviations.findingLabel")}</label>
          <select
            id="finding-select"
            data-testid="finding-select"
            value={finding ?? ""}
            onChange={(e) => {
              onSelectFinding(e.target.value === "" ? null : e.target.value);
            }}
          >
            <option value="">{t("deviations.findingAll")}</option>
            {FINDING_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {translateFinding(code)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="deviations-repo">{t("deviations.repoLabel")}</label>
          <input
            id="deviations-repo"
            type="search"
            data-testid="deviations-repo-input"
            placeholder={t("deviations.repoPlaceholder")}
            value={repo}
            onChange={(e) => {
              onRepoChange(e.target.value);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="deviations-gid">{t("deviations.gidLabel")}</label>
          <input
            id="deviations-gid"
            type="search"
            data-testid="deviations-gid-input"
            placeholder={t("deviations.gidPlaceholder")}
            value={gid}
            onChange={(e) => {
              onGidChange(e.target.value);
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="deviations-sort">{t("deviations.sortLabel")}</label>
          <select
            id="deviations-sort"
            data-testid="deviations-sort-select"
            value={sort}
            onChange={(e) => {
              onSortChange(toDeviationSort(e.target.value));
            }}
          >
            <option value="">{t("deviations.sortDefault")}</option>
            <option value="review_asc">{t("deviations.sortReviewAsc")}</option>
            <option value="review_desc">{t("deviations.sortReviewDesc")}</option>
          </select>
        </div>
      </div>
    </>
  );
}

function buildDeviationRequest(
  tab: DeviationTab,
  finding: string | null,
  repo: string,
  gid: string,
  sort: DeviationSort,
  todayStamp: string,
  cursor: string | null,
) {
  const query = deviationQueryForState(
    { tab, finding, repo, gid, sort, cursor: null, seenCursors: [] },
    new Date(`${todayStamp}T00:00:00Z`),
  );
  return {
    ...query,
    repo: repo === "" ? null : repo,
    gid: gid === "" ? null : gid,
    sort: sort === "" ? null : sort,
    cursor,
  };
}

function useDeviationsSync(
  tab: DeviationTab,
  finding: string | null,
  repo: string,
  gid: string,
  sort: DeviationSort,
  onSyncUrl: ((search: string) => void) | undefined,
): void {
  useEffect(() => {
    if (onSyncUrl !== undefined) {
      onSyncUrl(
        serializeDeviationsQuery({
          tab,
          finding,
          repo,
          gid,
          sort,
          cursor: null,
          seenCursors: [],
        }),
      );
    }
  }, [tab, finding, repo, gid, sort, onSyncUrl]);
}

function ErrorBanner({
  errorCode,
  "data-testid": testId,
}: {
  readonly errorCode: string | null;
  readonly "data-testid": string;
}): ReactNode {
  if (errorCode === null) {
    return null;
  }
  return (
    <div className="alert-error" role="alert" data-testid={testId}>
      {translateError(errorCode)}
    </div>
  );
}

/** Filterable, cursor-paginated dashboard of active repository deviations. */
export function DeviationsPage({
  api,
  initialSearch = "",
  debounceMs = 150,
  today = new Date(),
  onNavigate,
  onSyncUrl,
}: {
  readonly api: ForsetiApi;
  readonly initialSearch?: string;
  readonly debounceMs?: number;
  readonly today?: Date;
  readonly onNavigate: (path: string) => void;
  readonly onSyncUrl?: (search: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(deviationsReducer, initialSearch, parseDeviationsQuery);
  const [debouncedRepo, setDebouncedRepo] = useState(state.repo);
  const [debouncedGid, setDebouncedGid] = useState(state.gid);
  const todayStamp = today.toISOString().slice(0, 10);
  const { tab, finding, sort } = state;

  useEffect(() => {
    const parsed = parseDeviationsQuery(initialSearch);
    dispatch({ type: "sync", search: initialSearch });
    setDebouncedRepo(parsed.repo);
    setDebouncedGid(parsed.gid);
  }, [initialSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRepo(state.repo);
      setDebouncedGid(state.gid);
    }, debounceMs);
    return () => {
      clearTimeout(timer);
    };
  }, [state.repo, state.gid, debounceMs]);

  useDeviationsSync(tab, finding, debouncedRepo, debouncedGid, sort, onSyncUrl);

  const loadPage = useCallback(
    () =>
      api.listDeviations(
        buildDeviationRequest(tab, finding, debouncedRepo, debouncedGid, sort, todayStamp, null),
      ),
    [api, tab, finding, debouncedRepo, debouncedGid, sort, todayStamp],
  );
  const pageRes = useAsyncData(loadPage);
  const pager = useCursorLoadMore(
    loadPage,
    state.seenCursors,
    (cursor) =>
      api.listDeviations(
        buildDeviationRequest(tab, finding, debouncedRepo, debouncedGid, sort, todayStamp, cursor),
      ),
    (cursor) => {
      dispatch({ type: "advanceCursor", nextCursor: cursor });
    },
  );

  const firstPage = pageRes.data;
  const merged = mergeCursorPage(
    firstPage === null ? undefined : firstPage.items,
    firstPage === null ? undefined : firstPage.next_cursor,
    pager.extraItems,
    pager.extraCursor,
    pageRes.errorCode,
    pager.loadMoreError,
  );
  const totalCount = firstPage === null ? null : firstPage.total;

  return (
    <section>
      <h1 data-testid="deviations-heading">{t("deviations.title")}</h1>
      <DeviationsControls
        tab={tab}
        finding={finding}
        repo={state.repo}
        gid={state.gid}
        sort={sort}
        onSelectTab={(nextTab) => {
          dispatch({ type: "setTab", tab: nextTab });
        }}
        onSelectFinding={(nextFinding) => {
          dispatch({ type: "setFinding", finding: nextFinding });
        }}
        onRepoChange={(value) => {
          dispatch({ type: "setRepo", value });
        }}
        onGidChange={(value) => {
          dispatch({ type: "setGid", value });
        }}
        onSortChange={(value) => {
          dispatch({ type: "setSort", value });
        }}
      />
      <ErrorBanner errorCode={merged.errorCode} data-testid="deviations-error" />
      <DeviationsBody
        loading={pageRes.loading}
        loadingMore={pager.loadingMore}
        items={merged.items}
        total={totalCount}
        nextCursor={merged.nextCursor}
        onNavigate={onNavigate}
        onLoadMore={(cursor) => {
          void pager.loadMore(cursor);
        }}
      />
    </section>
  );
}
