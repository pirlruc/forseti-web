import { useCallback, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, RepoSummary } from "../api/client.ts";
import { AppLink } from "../components/AppLink.tsx";
import { formatTimestamp } from "../i18n/format.ts";
import { translateError } from "../i18n/index.ts";
import { useAsyncData } from "../state/useAsyncData.ts";

type RepoSort = "name" | "deviations" | "findings" | "recent";

function sortRepos(repos: readonly RepoSummary[], sort: RepoSort): readonly RepoSummary[] {
  const copy = [...repos];
  if (sort === "deviations") {
    return copy.sort((a, b) => b.deviation_count - a.deviation_count);
  }
  if (sort === "findings") {
    return copy.sort((a, b) => b.findings_count - a.findings_count);
  }
  if (sort === "recent") {
    return copy.sort((a, b) => (b.last_report_at ?? "").localeCompare(a.last_report_at ?? ""));
  }
  return copy.sort((a, b) => a.full_name.localeCompare(b.full_name));
}

function toRepoSort(value: string): RepoSort {
  if (value === "deviations" || value === "findings" || value === "recent") {
    return value;
  }
  return "name";
}

function filterRepos(repos: readonly RepoSummary[], query: string): readonly RepoSummary[] {
  const q = query.trim().toLowerCase();
  if (q === "") {
    return repos;
  }
  return repos.filter(
    (repo) =>
      repo.full_name.toLowerCase().includes(q) ||
      (repo.latest_tag ?? "").toLowerCase().includes(q),
  );
}

/** Overview table of repositories reporting guardrail deviations. */
export function ReposPage({
  api,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<RepoSort>("name");
  const load = useCallback(() => api.listRepos(), [api]);
  const { data, loading, errorCode } = useAsyncData(load);
  const repos = data ?? [];
  const visible = sortRepos(filterRepos(repos, query), sort);

  if (errorCode !== null) {
    return (
      <div className="alert-error" role="alert" data-testid="repos-error">
        {translateError(errorCode)}
      </div>
    );
  }
  if (loading) {
    return (
      <p role="status" aria-live="polite" data-testid="repos-loading">
        {t("app.loading")}
      </p>
    );
  }

  return (
    <section>
      <h1 data-testid="repos-heading">{t("repos.title")}</h1>
      {repos.length > 0 ? (
        <div className="controls-row">
          <div className="field field-grow">
            <label htmlFor="repos-search">{t("repos.searchLabel")}</label>
            <input
              id="repos-search"
              type="search"
              data-testid="repos-search"
              placeholder={t("repos.searchPlaceholder")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="repos-sort">{t("repos.sortLabel")}</label>
            <select
              id="repos-sort"
              data-testid="repos-sort"
              value={sort}
              onChange={(e) => {
                setSort(toRepoSort(e.target.value));
              }}
            >
              <option value="name">{t("repos.sortName")}</option>
              <option value="deviations">{t("repos.sortDeviations")}</option>
              <option value="findings">{t("repos.sortFindings")}</option>
              <option value="recent">{t("repos.sortRecent")}</option>
            </select>
          </div>
        </div>
      ) : null}
      {repos.length === 0 ? (
        <p className="card" data-testid="repos-empty">
          {t("repos.empty")}
        </p>
      ) : visible.length === 0 ? (
        <p className="card" data-testid="repos-empty-filtered">
          {t("repos.emptyFiltered")}
        </p>
      ) : (
        <div className="card table-scroll">
          <table className="data-table" data-testid="repos-table">
            <thead>
              <tr>
                <th>{t("detail.columns.repo")}</th>
                <th>{t("repos.latestTag")}</th>
                <th>{t("repos.deviations")}</th>
                <th>{t("repos.findings")}</th>
                <th>{t("repos.lastReported")}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((repo) => {
                const href = `/repos/${repo.full_name}`;
                return (
                  <tr key={repo.id} data-testid={`repo-row-${repo.full_name}`}>
                    <td>
                      <AppLink
                        href={href}
                        data-testid={`repo-link-${repo.full_name}`}
                        onNavigate={onNavigate}
                      >
                        {repo.full_name}
                      </AppLink>
                    </td>
                    <td>
                      {repo.latest_tag ?? t("repos.emptyDash")}{" "}
                      {repo.latest_status !== null ? (
                        <span className="badge">{repo.latest_status}</span>
                      ) : null}
                    </td>
                    <td>{repo.deviation_count}</td>
                    <td>
                      <span
                        className={
                          repo.findings_count > 0 ? "badge badge-danger" : "badge badge-ok"
                        }
                      >
                        {repo.findings_count}
                      </span>
                    </td>
                    <td>
                      {repo.last_report_at === null
                        ? t("repos.emptyDash")
                        : formatTimestamp(repo.last_report_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
