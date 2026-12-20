import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, ReportDetailResponse } from "../api/client.ts";
import { formatTimestamp } from "../i18n/format.ts";
import { translateError } from "../i18n/index.ts";
import { useAsyncData } from "../state/useAsyncData.ts";
import { AppLink } from "./AppLink.tsx";

const TITLE_ID = "report-detail-title";

function ReportDetailBody({
  detail,
  onNavigate,
}: {
  readonly detail: ReportDetailResponse;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      <p className="muted">
        {t("repos.receivedAt")}: {formatTimestamp(detail.received_at)} · {t("repos.deviations")}:{" "}
        {detail.deviations.length}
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
  );
}

/** Modal report view. The native dialog supplies the focus trap, Escape, and focus return. */
export function ReportDetailDialog({
  api,
  reportId,
  onClose,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly reportId: number;
  readonly onClose: () => void;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const load = useCallback(() => api.getReportDetail(reportId), [api, reportId]);
  const { data: detail, loading, errorCode } = useAsyncData(load);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal-panel"
      aria-labelledby={TITLE_ID}
      data-testid="report-detail-modal"
      onClose={onClose}
    >
      <div className="meta-row" style={{ justifyContent: "space-between" }}>
        <h2 id={TITLE_ID}>
          {detail !== null
            ? t("repos.reportDetailTitle", { tag: detail.tag })
            : t("repos.reportDetailHeading")}
        </h2>
        <button
          type="button"
          data-testid="close-report-detail"
          onClick={() => dialogRef.current?.close()}
        >
          {t("repos.closeDetail")}
        </button>
      </div>
      {loading ? (
        <p role="status" aria-live="polite">
          {t("app.loading")}
        </p>
      ) : null}
      {errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="report-detail-error">
          {translateError(errorCode)}
        </div>
      ) : null}
      {detail !== null ? <ReportDetailBody detail={detail} onNavigate={onNavigate} /> : null}
    </dialog>
  );
}
