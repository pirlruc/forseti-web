import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, ReportDiffResponse } from "../api/client.ts";
import { translateError } from "../i18n/index.ts";
import { useAsyncData } from "../state/useAsyncData.ts";

function DiffSection({ diff }: { readonly diff: ReportDiffResponse }): ReactNode {
  const { t } = useTranslation();
  const isEmpty =
    diff.added.length === 0 && diff.removed.length === 0 && diff.changed.length === 0;
  if (isEmpty) {
    return (
      <p className="muted" data-testid="diff-empty">
        {t("repos.diffEmpty")}
      </p>
    );
  }
  return (
    <div data-testid="diff-results">
      {diff.added.length > 0 ? (
        <div data-testid="diff-added">
          <h3>{t("repos.diffAdded")}</h3>
          {diff.added.map((item) => (
            <div key={item.id}>
              <span className="badge badge-ok">{item.gid}</span>
              <span>{item.why}</span>
            </div>
          ))}
        </div>
      ) : null}
      {diff.removed.length > 0 ? (
        <div data-testid="diff-removed">
          <h3>{t("repos.diffRemoved")}</h3>
          {diff.removed.map((item) => (
            <div key={item.id}>
              <span className="badge badge-danger">{item.gid}</span>
              <span>{item.why}</span>
            </div>
          ))}
        </div>
      ) : null}
      {diff.changed.length > 0 ? (
        <div data-testid="diff-changed">
          <h3>{t("repos.diffChanged")}</h3>
          {diff.changed.map((change) => (
            <div key={`${change.gid}:${change.key ?? ""}`}>
              <span className="badge badge-warn">{change.gid}</span>
              <span>{change.changed_fields.join(", ")}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RepoDiffCard({
  api,
  reports,
}: {
  readonly api: ForsetiApi;
  readonly reports: readonly { readonly id: number; readonly tag: string }[];
}): ReactNode {
  const { t } = useTranslation();
  const latest = reports[0];
  const previous = reports[1] ?? latest;
  const [baselineId, setBaselineId] = useState<number>(() => previous?.id ?? 0);
  const [targetId, setTargetId] = useState<number>(() => latest?.id ?? 0);

  useEffect(() => {
    setTargetId(latest?.id ?? 0);
    setBaselineId(previous?.id ?? 0);
  }, [latest?.id, previous?.id]);

  const loadDiff = useCallback(() => api.diffReports(targetId, baselineId), [api, targetId, baselineId]);
  const { data: diff, errorCode } = useAsyncData(loadDiff);

  return (
    <div className="card" data-testid="repo-diff-card">
      <h2>{t("repos.diffTitle")}</h2>
      <div className="controls-row">
        <div className="field">
          <label htmlFor="diff-baseline">{t("repos.baselineLabel")}</label>
          <select
            id="diff-baseline"
            data-testid="diff-baseline-select"
            value={String(baselineId)}
            onChange={(e) => {
              setBaselineId(Number(e.target.value));
            }}
          >
            {reports.map((report) => (
              <option key={report.id} value={String(report.id)}>
                {report.tag}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="diff-target">{t("repos.targetLabel")}</label>
          <select
            id="diff-target"
            data-testid="diff-target-select"
            value={String(targetId)}
            onChange={(e) => {
              setTargetId(Number(e.target.value));
            }}
          >
            {reports.map((report) => (
              <option key={report.id} value={String(report.id)}>
                {report.tag}
              </option>
            ))}
          </select>
        </div>
      </div>
      {errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="repo-detail-error">
          {translateError(errorCode)}
        </div>
      ) : null}
      {diff !== null ? <DiffSection diff={diff} /> : null}
    </div>
  );
}

/** Repository tag timeline, findings badges, and two-report deviation diff view. */
export function RepoDetailPage({
  api,
  owner,
  name,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly owner: string;
  readonly name: string;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const load = useCallback(() => api.getRepo(owner, name), [api, owner, name]);
  const { data: detail, errorCode } = useAsyncData(load);

  if (errorCode !== null) {
    return (
      <div className="alert-error" role="alert" data-testid="repo-detail-error">
        {translateError(errorCode)}
      </div>
    );
  }
  if (detail === null) {
    return <p data-testid="repo-detail-loading">{t("app.loading")}</p>;
  }

  return (
    <section>
      <p>
        <a
          href="/repos"
          data-testid="repo-detail-back"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/repos");
          }}
        >
          {t("repos.back")}
        </a>
      </p>
      <h1 data-testid="repo-detail-heading">{detail.repo.full_name}</h1>
      <div className="card">
        <h2>{t("repos.reportsTitle")}</h2>
        <table className="data-table" data-testid="repo-reports-table">
          <thead>
            <tr>
              <th>{t("detail.columns.tag")}</th>
              <th>{t("repos.status")}</th>
              <th>{t("repos.guardrailsVersion")}</th>
              <th>{t("repos.deviations")}</th>
              <th>{t("repos.findings")}</th>
              <th>{t("repos.receivedAt")}</th>
            </tr>
          </thead>
          <tbody>
            {detail.reports.map((report) => (
              <tr key={report.id} data-testid={`report-row-${report.tag}`}>
                <td>{report.tag}</td>
                <td>{report.status}</td>
                <td>{report.guardrails_commit !== null ? report.guardrails_commit.slice(0, 7) : ""}</td>
                <td>{report.deviation_count}</td>
                <td>
                  <span
                    className={
                      report.findings_count > 0 ? "badge badge-danger" : "badge badge-ok"
                    }
                  >
                    {report.findings_count}
                  </span>
                </td>
                <td>{report.received_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail.reports.length > 0 ? <RepoDiffCard api={api} reports={detail.reports} /> : null}
    </section>
  );
}
