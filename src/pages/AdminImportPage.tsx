import { useCallback, useState, type ReactNode, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, ImportVersionResponse } from "../api/client.ts";
import { translateError } from "../i18n/index.ts";
import { errorCodeOf, useAsyncData } from "../state/useAsyncData.ts";

/** Admin view for fetching a guardrails release by tag or uploading a catalog JSON file. */
export function AdminImportPage({ api }: { readonly api: ForsetiApi }): ReactNode {
  const { t } = useTranslation();
  const [tag, setTag] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportVersionResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadVersions = useCallback(() => api.listVersions(), [api]);
  const versionsRes = useAsyncData(loadVersions);

  async function runImport(action: () => Promise<ImportVersionResponse>): Promise<void> {
    setBusy(true);
    setActionError(null);
    setResult(null);
    try {
      const imported = await action();
      setResult(imported);
      versionsRes.reload();
    } catch (err) {
      setActionError(errorCodeOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleFetch(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const targetTag = tag.trim();
    await runImport(() => api.fetchVersion(targetTag));
    setTag("");
  }

  async function handleUpload(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (file !== null) {
      await runImport(() => api.uploadVersion(file));
    }
  }

  const errorCode = actionError ?? versionsRes.errorCode;

  return (
    <section>
      <h1 data-testid="import-heading">{t("import.title")}</h1>
      {errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="import-error">
          {translateError(errorCode)}
        </div>
      ) : null}
      {result !== null ? (
        <div className="alert-ok meta-row" style={{ justifyContent: "space-between" }} data-testid="import-result">
          <span>
            {t(result.created ? "import.resultCreated" : "import.resultIdempotent", {
              tag: result.tag,
              count: result.guardrail_count,
              resolved: result.resolved_reports,
            })}
          </span>
          <button
            type="button"
            data-testid="import-result-dismiss"
            onClick={() => {
              setResult(null);
            }}
          >
            {t("import.resetResult")}
          </button>
        </div>
      ) : null}
      <div className="card">
        <h2>{t("import.fetchHeading")}</h2>
        <form className="controls-row" onSubmit={(e) => void handleFetch(e)}>
          <div className="field field-grow">
            <label htmlFor="fetch-tag">{t("import.tagLabel")}</label>
            <input
              id="fetch-tag"
              type="text"
              required
              data-testid="fetch-tag-input"
              placeholder={t("import.tagPlaceholder")}
              value={tag}
              onChange={(e) => {
                setTag(e.target.value);
              }}
            />
          </div>
          <button type="submit" className="primary" disabled={busy} data-testid="fetch-tag-submit">
            {t("import.fetchSubmit")}
          </button>
        </form>
      </div>
      <div className="card">
        <h2>{t("import.uploadHeading")}</h2>
        <form className="controls-row" onSubmit={(e) => void handleUpload(e)}>
          <div className="field field-grow">
            <label htmlFor="upload-file">{t("import.fileLabel")}</label>
            <input
              id="upload-file"
              type="file"
              accept="application/json,.json"
              data-testid="upload-file-input"
              onChange={(e) => {
                setFile(e.target.files?.item(0) ?? null);
              }}
            />
          </div>
          <button
            type="submit"
            className="primary"
            disabled={busy || file === null}
            data-testid="upload-submit"
          >
            {t("import.uploadSubmit")}
          </button>
        </form>
      </div>
      <div className="card table-scroll" data-testid="imported-versions">
        <h2>{t("import.versionsHeading")}</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("detail.columns.tag")}</th>
              <th>{t("import.commitSha")}</th>
              <th>{t("import.indexSha")}</th>
              <th>{t("import.importedAt")}</th>
            </tr>
          </thead>
          <tbody>
            {(versionsRes.data ?? []).map((ver) => (
              <tr key={ver.id} data-testid={`version-row-${ver.tag}`}>
                <td>
                  <span className="gid">{ver.tag}</span>{" "}
                  {ver.is_latest ? (
                    <span className="badge badge-ok">{t("import.latestBadge")}</span>
                  ) : null}
                </td>
                <td>{ver.commit_sha.slice(0, 7)}</td>
                <td>{ver.index_sha256.slice(0, 12)}</td>
                <td>{ver.imported_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
