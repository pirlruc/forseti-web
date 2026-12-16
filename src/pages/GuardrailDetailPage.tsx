import { useCallback, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, GuardrailDetailResponse } from "../api/client.ts";
import { AppLink } from "../components/AppLink.tsx";
import { translateError, translateFinding } from "../i18n/index.ts";
import { guardrailSourceUrl } from "../state/reducer.ts";
import { useAsyncData } from "../state/useAsyncData.ts";

function ThresholdsTable({
  thresholds,
}: {
  readonly thresholds: GuardrailDetailResponse["thresholds"];
}): ReactNode {
  const { t } = useTranslation();
  if (thresholds.length === 0) {
    return <p className="muted">{t("detail.noThresholds")}</p>;
  }
  return (
    <div className="table-scroll">
      <table className="data-table" data-testid="detail-thresholds">
        <thead>
          <tr>
            <th>{t("detail.columns.key")}</th>
            <th>{t("detail.columns.defaultValue")}</th>
          </tr>
        </thead>
        <tbody>
          {thresholds.map((item) => (
            <tr key={`${item.pack_dir}:${item.key}`}>
              <td>{item.key}</td>
              <td>{item.default_value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DeviationsTable({
  deviations,
  onNavigate,
}: {
  readonly deviations: GuardrailDetailResponse["current_deviations"];
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  if (deviations.length === 0) {
    return (
      <p className="muted" data-testid="detail-no-deviations">
        {t("detail.noDeviations")}
      </p>
    );
  }
  return (
    <div className="table-scroll">
      <table className="data-table" data-testid="detail-deviations">
        <thead>
          <tr>
            <th>{t("detail.columns.repo")}</th>
            <th>{t("detail.columns.tag")}</th>
            <th>{t("detail.columns.defaultValue")}</th>
            <th>{t("detail.columns.value")}</th>
            <th>{t("detail.columns.why")}</th>
            <th>{t("detail.columns.epic")}</th>
            <th>{t("detail.columns.review")}</th>
            <th>{t("detail.columns.findings")}</th>
          </tr>
        </thead>
        <tbody>
          {deviations.map((dev) => {
            const href = `/repos/${dev.repo_full_name}`;
            return (
              <tr key={`${dev.repo_full_name}:${String(dev.report_id)}:${dev.key ?? ""}`}>
                <td>
                  <AppLink
                    href={href}
                    data-testid={`deviating-repo-${dev.repo_full_name}`}
                    onNavigate={onNavigate}
                  >
                    {dev.repo_full_name}
                  </AppLink>
                </td>
                <td>{dev.report_tag}</td>
                <td>{dev.org_default ?? ""}</td>
                <td>{dev.repo_value ?? ""}</td>
                <td>{dev.why}</td>
                <td>{dev.epic}</td>
                <td>{dev.review}</td>
                <td>
                  {dev.findings.map((finding) => (
                    <span key={finding} className="badge badge-danger">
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
  );
}

/** Detail page showing guardrail text, rationale, thresholds, deviating repos, and history. */
export function GuardrailDetailPage({
  api,
  gid,
  version,
  onNavigate,
}: {
  readonly api: ForsetiApi;
  readonly gid: string;
  readonly version: string | null;
  readonly onNavigate: (path: string) => void;
}): ReactNode {
  const { t } = useTranslation();
  const load = useCallback(() => api.getGuardrail(gid, version), [api, gid, version]);
  const { data: detail, errorCode } = useAsyncData(load);

  if (errorCode !== null) {
    return (
      <div className="alert-error" role="alert" data-testid="detail-error">
        {translateError(errorCode)}
      </div>
    );
  }
  if (detail === null) {
    return (
      <p role="status" aria-live="polite" data-testid="detail-loading">
        {t("app.loading")}
      </p>
    );
  }

  const rule = detail.guardrail;
  const sourceHref = guardrailSourceUrl(rule.version_tag, rule.source_path, rule.source_line);

  return (
    <section>
      <p>
        <AppLink href="/guardrails" data-testid="detail-back" onNavigate={onNavigate}>
          {t("detail.back")}
        </AppLink>
      </p>
      <article className="card" data-testid="detail-main">
        <div className="meta-row">
          <h1 className="gid" data-testid="detail-gid">
            {rule.gid}
          </h1>
          <span className="badge">{rule.version_tag}</span>
          <span className="badge">{rule.pack_dir}</span>
          <span className="badge">{rule.kind}</span>
          <span className="badge">{rule.category}</span>
          {rule.languages.map((lang) => (
            <span key={lang} className="badge">
              {lang}
            </span>
          ))}
        </div>
        <p className="muted">{rule.section}</p>
        <p data-testid="detail-text">{rule.text}</p>
        {rule.rationale !== null ? (
          <div>
            <h2>{t("detail.rationale")}</h2>
            <p data-testid="detail-rationale">{rule.rationale}</p>
          </div>
        ) : null}
        <p>
          <a
            href={sourceHref}
            target="_blank"
            rel="noreferrer"
            data-testid="guardrail-source-link"
          >
            {t("detail.sourceLink")}
          </a>
        </p>
      </article>
      <section className="card">
        <h2>{t("detail.thresholds")}</h2>
        <ThresholdsTable thresholds={detail.thresholds} />
      </section>
      <section className="card">
        <h2>{t("detail.deviations")}</h2>
        <DeviationsTable deviations={detail.current_deviations} onNavigate={onNavigate} />
      </section>
      <section className="card" data-testid="detail-history">
        <h2>{t("detail.history")}</h2>
        {detail.history.map((entry) => {
          const verHref = `/guardrails/${encodeURIComponent(rule.gid)}?version=${encodeURIComponent(entry.version_tag)}`;
          return (
            <div key={entry.version_tag} className="meta-row">
              <AppLink
                href={verHref}
                className="badge"
                data-testid={`history-version-${entry.version_tag}`}
                onNavigate={onNavigate}
              >
                {entry.version_tag}
              </AppLink>
              {entry.deprecated ? (
                <span className="badge badge-warn">{t("guardrails.deprecatedBadge")}</span>
              ) : null}
              <span>{entry.text}</span>
            </div>
          );
        })}
      </section>
    </section>
  );
}
