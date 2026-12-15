import { useCallback, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi } from "../api/client.ts";
import { translateError } from "../i18n/index.ts";
import { useAsyncData } from "../state/useAsyncData.ts";

/** Overview table of repositories reporting guardrail deviations. */
export function ReposPage({
  api,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const load = useCallback(() => api.listRepos(), [api]);
  const { data, loading, errorCode } = useAsyncData(load);
  const repos = data ?? [];

  if (errorCode !== null) {
    return (
      <div className="alert-error" role="alert" data-testid="repos-error">
        {translateError(errorCode)}
      </div>
    );
  }
  if (loading) {
    return <p data-testid="repos-loading">{t("app.loading")}</p>;
  }

  return (
    <section>
      <h1 data-testid="repos-heading">{t("repos.title")}</h1>
      {repos.length === 0 ? (
        <p className="card" data-testid="repos-empty">
          {t("repos.empty")}
        </p>
      ) : (
        <div className="card">
          <table className="data-table" data-testid="repos-table">
            <thead>
              <tr>
                <th>{t("detail.columns.repo")}</th>
                <th>{t("repos.latestTag")}</th>
                <th>{t("repos.deviations")}</th>
                <th>{t("repos.findings")}</th>
              </tr>
            </thead>
            <tbody>
              {repos.map((repo) => {
                const href = `/repos/${repo.full_name}`;
                return (
                  <tr key={repo.id} data-testid={`repo-row-${repo.full_name}`}>
                    <td>
                      <a
                        href={href}
                        data-testid={`repo-link-${repo.full_name}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href);
                        }}
                      >
                        {repo.full_name}
                      </a>
                    </td>
                    <td>{repo.latest_tag ?? ""}</td>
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
