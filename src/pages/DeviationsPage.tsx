import { useCallback, useEffect, useReducer, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { DeviationsPage as DeviationsResponse, ForsetiApi } from "../api/client.ts";
import { translateError } from "../i18n/index.ts";
import {
  deviationQueryForState,
  deviationsReducer,
  INITIAL_DEVIATIONS_STATE,
  resolveNextCursor,
  type DeviationTab,
} from "../state/reducer.ts";
import { errorCodeOf, mergeCursorPage, useAsyncData } from "../state/useAsyncData.ts";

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

function DeviationsBody({
  loading,
  items,
  nextCursor,
  onNavigate,
  onLoadMore,
}: {
  readonly loading: boolean;
  readonly items: readonly DeviationsResponse["items"][number][];
  readonly nextCursor: string | null;
  readonly onNavigate: (path: string) => void;
  readonly onLoadMore: (cursor: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      {loading ? <p data-testid="deviations-loading">{t("app.loading")}</p> : null}
      {!loading && items.length === 0 ? (
        <p className="card" data-testid="deviations-empty">
          {t("deviations.empty")}
        </p>
      ) : null}
      {items.length > 0 ? (
        <div className="card">
          <table className="data-table" data-testid="deviations-table">
            <thead>
              <tr>
                <th>{t("detail.columns.repo")}</th>
                <th>{t("detail.columns.tag")}</th>
                <th>{t("detail.columns.key")}</th>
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
                  <tr key={item.id} data-testid={`deviation-row-${item.gid}`}>
                    <td>
                      <a
                        href={repoHref}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(repoHref);
                        }}
                      >
                        {item.repo_full_name}
                      </a>
                    </td>
                    <td>{item.report_tag}</td>
                    <td>
                      <a
                        href={ruleHref}
                        className="gid"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(ruleHref);
                        }}
                      >
                        {item.gid}
                      </a>
                    </td>
                    <td>{item.epic}</td>
                    <td>{item.review}</td>
                    <td>
                      {item.findings.map((finding) => (
                        <span key={finding} className="badge badge-danger">
                          {finding}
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
          onClick={() => {
            onLoadMore(nextCursor);
          }}
        >
          {t("deviations.loadMore")}
        </button>
      ) : null}
    </>
  );
}

function DeviationsControls({
  tab,
  finding,
  onSelectTab,
  onSelectFinding,
}: {
  readonly tab: DeviationTab;
  readonly finding: string | null;
  readonly onSelectTab: (nextTab: DeviationTab) => void;
  readonly onSelectFinding: (nextFinding: string | null) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      <div className="tabs">
        <button
          type="button"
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
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}

/** Filterable, cursor-paginated dashboard of active repository deviations. */
export function DeviationsPage({
  api,
  today = new Date(),
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly today?: Date;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(deviationsReducer, INITIAL_DEVIATIONS_STATE);
  const [extraItems, setExtraItems] = useState<DeviationsResponse["items"]>([]);
  const [extraCursor, setExtraCursor] = useState<string | null | undefined>(undefined);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const todayStamp = today.toISOString().slice(0, 10);
  const { tab, finding } = state;

  const loadPage = useCallback(() => {
    const query = deviationQueryForState(
      { tab, finding, cursor: null, seenCursors: [] },
      new Date(`${todayStamp}T00:00:00Z`),
    );
    return api.listDeviations({ ...query, cursor: null });
  }, [api, tab, finding, todayStamp]);
  const pageRes = useAsyncData(loadPage);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(undefined);
    setLoadMoreError(null);
  }, [loadPage]);

  async function handleLoadMore(cursor: string): Promise<void> {
    const query = deviationQueryForState(
      { tab, finding, cursor, seenCursors: state.seenCursors },
      new Date(`${todayStamp}T00:00:00Z`),
    );
    try {
      const page = await api.listDeviations({ ...query, cursor });
      setExtraItems((prev) => [...prev, ...page.items]);
      const paged = resolveNextCursor(cursor, state.seenCursors, page.next_cursor);
      dispatch({ type: "advanceCursor", nextCursor: cursor });
      setExtraCursor(paged.cursor);
    } catch (err) {
      setLoadMoreError(errorCodeOf(err));
    }
  }

  function selectTab(nextTab: DeviationTab): void {
    dispatch({ type: "setTab", tab: nextTab });
  }

  const merged = mergeCursorPage(
    pageRes.data?.items,
    pageRes.data?.next_cursor,
    extraItems,
    extraCursor,
    pageRes.errorCode,
    loadMoreError,
  );

  return (
    <section>
      <h1 data-testid="deviations-heading">{t("deviations.title")}</h1>
      <DeviationsControls
        tab={tab}
        finding={finding}
        onSelectTab={selectTab}
        onSelectFinding={(nextFinding) => {
          dispatch({ type: "setFinding", finding: nextFinding });
        }}
      />
      {merged.errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="deviations-error">
          {translateError(merged.errorCode)}
        </div>
      ) : null}
      <DeviationsBody
        loading={pageRes.loading}
        items={merged.items}
        nextCursor={merged.nextCursor}
        onNavigate={onNavigate}
        onLoadMore={(cursor) => void handleLoadMore(cursor)}
      />
    </section>
  );
}
