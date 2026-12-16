import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, ReportDetailResponse, ReportDiffResponse } from "../api/client.ts";
import { AppLink } from "../components/AppLink.tsx";
import { translateError } from "../i18n/index.ts";
import { errorCodeOf, useAsyncData } from "../state/useAsyncData.ts";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatScalar(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

function formatDiffChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  fields: readonly string[],
  formatPair: (b: string, a: string) => string,
): string {
  return fields
    .map((field) => formatPair(formatScalar(before[field]), formatScalar(after[field])).replace(/^/, `${field}: `))
    .join(" · ");
}

function DiffSection({
  diff,
  onNavigate,
}: {
  readonly diff: ReportDiffResponse;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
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
            <div key={item.id} className="meta-row">
              <AppLink
                href={`/guardrails/${encodeURIComponent(item.gid)}`}
                className="badge badge-danger"
                onNavigate={onNavigate}
              >
                {item.gid}
              </AppLink>
              <span>{item.why}</span>
            </div>
          ))}
        </div>
      ) : null}
      {diff.removed.length > 0 ? (
        <div data-testid="diff-removed">
          <h3>{t("repos.diffRemoved")}</h3>
          {diff.removed.map((item) => (
            <div key={item.id} className="meta-row">
              <AppLink
                href={`/guardrails/${encodeURIComponent(item.gid)}`}
                className="badge badge-ok"
                onNavigate={onNavigate}
              >
                {item.gid}
              </AppLink>
              <span>{item.why}</span>
            </div>
          ))}
        </div>
      ) : null}
      {diff.changed.length > 0 ? (
        <div data-testid="diff-changed">
          <h3>{t("repos.diffChanged")}</h3>
          {diff.changed.map((change) => (
            <div key={`${change.gid}:${change.key ?? ""}`} className="meta-row">
              <AppLink
                href={`/guardrails/${encodeURIComponent(change.gid)}`}
                className="badge badge-warn"
                onNavigate={onNavigate}
              >
                {change.gid}
              </AppLink>
              <span>
                {formatDiffChanges(change.before, change.after, change.changed_fields, (b, a) =>
                  t("repos.diffValueChange", { before: b, after: a }),
                )}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ReportDetailModal({
  detail,
  loading,
  errorCode,
  onClose,
  onNavigate,
}: {
  readonly detail: ReportDetailResponse | null;
  readonly loading: boolean;
  readonly errorCode: string | null;
  readonly onClose: () => void;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" data-testid="report-detail-modal">
      <div className="modal-panel">
        <div className="meta-row" style={{ justifyContent: "space-between" }}>
          <h2>{detail !== null ? t("repos.reportDetailTitle", { tag: detail.tag }) : t("app.loading")}</h2>
          <button type="button" data-testid="close-report-detail" onClick={onClose}>
            {t("repos.closeDetail")}
          </button>
        </div>
        {loading ? <p>{t("app.loading")}</p> : null}
        {errorCode !== null ? (
          <div className="alert-error" role="alert">
            {translateError(errorCode)}
          </div>
        ) : null}
        {detail !== null ? (
          <>
            <p className="muted">
              {t("repos.receivedAt")}: {detail.received_at} ·{" "}
              {t("repos.deviations")}: {detail.deviations.length}
            </p>
            {detail.deviations.length === 0 ? (
              <p className="muted">{t("repos.reportNoDeviations")}</p>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t("detail.columns.guardrail")}</th>
                      <th>{t("detail.columns.key")}</th>
                      <th>{t("detail.columns.value")}</th>
                      <th>{t("detail.columns.epic")}</th>
                      <th>{t("detail.columns.review")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.deviations.map((dev) => (
                      <tr key={dev.id}>
                        <td>
                          <AppLink
                            href={`/guardrails/${encodeURIComponent(dev.gid)}`}
                            className="gid"
                            onNavigate={onNavigate}
                          >
                            {dev.gid}
                          </AppLink>
                        </td>
                        <td>{dev.key ?? ""}</td>
                        <td>{dev.repo_value ?? dev.why}</td>
                        <td>{dev.epic}</td>
                        <td>{dev.review}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}

function RepoDiffCard({
  api,
  reports,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly reports: readonly { readonly id: number; readonly tag: string }[];
  readonly onNavigate: (path: string) => void;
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
      {diff !== null ? <DiffSection diff={diff} onNavigate={onNavigate} /> : null}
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
  const [selectedReport, setSelectedReport] = useState<ReportDetailResponse | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  async function inspectReport(reportId: number): Promise<void> {
    setModalOpen(true);
    setSelectedReport(null);
    setReportError(null);
    setReportLoading(true);
    try {
      setSelectedReport(await api.getReportDetail(reportId));
    } catch (err) {
      setReportError(errorCodeOf(err));
    } finally {
      setReportLoading(false);
    }
  }

  if (errorCode !== null) {
    return (
      <div className="alert-error" role="alert" data-testid="repo-detail-error">
        {translateError(errorCode)}
      </div>
    );
  }
  if (detail === null) {
    return (
      <p role="status" aria-live="polite" data-testid="repo-detail-loading">
        {t("app.loading")}
      </p>
    );
  }

  return (
    <section>
      <p>
        <AppLink href="/repos" data-testid="repo-detail-back" onNavigate={onNavigate}>
          {t("repos.back")}
        </AppLink>
      </p>
      <h1 data-testid="repo-detail-heading">{detail.repo.full_name}</h1>
      <div className="card table-scroll">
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
              <th />
            </tr>
          </thead>
          <tbody>
            {detail.reports.map((report) => (
              <tr key={report.id} data-testid={`report-row-${report.tag}`}>
                <td>{report.tag}</td>
                <td>{report.status}</td>
                <td>
                  {report.guardrails_version_tag ?? ""}{" "}
                  {report.guardrails_commit !== null ? (
                    <code className="gid">{report.guardrails_commit.slice(0, 7)}</code>
                  ) : null}
                </td>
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
                <td>{formatTimestamp(report.received_at)}</td>
                <td>
                  <button
                    type="button"
                    data-testid={`inspect-report-${report.tag}`}
                    onClick={() => {
                      void inspectReport(report.id);
                    }}
                  >
                    {t("repos.viewReport")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail.reports.length >= 2 ? (
        <RepoDiffCard api={api} reports={detail.reports} onNavigate={onNavigate} />
      ) : detail.reports.length === 1 ? (
        <p className="card muted" data-testid="diff-single-report">
          {t("repos.diffSingleReport")}
        </p>
      ) : null}
      {modalOpen ? (
        <ReportDetailModal
          detail={selectedReport}
          loading={reportLoading}
          errorCode={reportError}
          onClose={() => {
            setModalOpen(false);
          }}
          onNavigate={onNavigate}
        />
      ) : null}
    </section>
  );
}
