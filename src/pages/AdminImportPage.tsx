import { useCallback, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";

import type { ForsetiApi, GuardrailVersionItem, ImportVersionResponse } from "../api/client.ts";
import { formatTimestamp } from "../i18n/format.ts";
import { translateError } from "../i18n/index.ts";
import { errorCodeOf, useAsyncData } from "../state/useAsyncData.ts";

function VersionsTableCard({
  loading,
  versions,
}: {
  readonly loading: boolean;
  readonly versions: readonly GuardrailVersionItem[];
}): ReactNode {
  const { t } = useTranslation();
  return (
    <div className="card table-scroll" data-testid="imported-versions">
      <h2>{t("import.versionsHeading")}</h2>
      {loading ? (
        <p role="status" aria-live="polite" data-testid="versions-loading">
          {t("app.loading")}
        </p>
      ) : versions.length === 0 ? (
        <p className="muted" data-testid="versions-empty">
          {t("import.versionsEmpty")}
        </p>
      ) : (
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
            {versions.map((ver) => (
              <tr key={ver.id} data-testid={`version-row-${ver.tag}`}>
                <td>
                  <span className="gid">{ver.tag}</span>{" "}
                  {ver.is_latest ? (
                    <span className="badge badge-ok">{t("import.latestBadge")}</span>
                  ) : null}
                </td>
                <td>{ver.commit_sha.slice(0, 7)}</td>
                <td>{ver.index_sha256.slice(0, 12)}</td>
                <td>{formatTimestamp(ver.imported_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ImportStatusBanners({
  errorCode,
  result,
  onDismissResult,
}: {
  readonly errorCode: string | null;
  readonly result: ImportVersionResponse | null;
  readonly onDismissResult: () => void;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      {errorCode !== null ? (
        <div className="alert-error" role="alert" data-testid="import-error">
          {translateError(errorCode)}
        </div>
      ) : null}
      {result !== null ? (
        <div
          className="alert-ok meta-row"
          role="status"
          aria-live="polite"
          style={{ justifyContent: "space-between" }}
          data-testid="import-result"
        >
          <span>
            {t(result.created ? "import.resultCreated" : "import.resultIdempotent", {
              tag: result.tag,
              count: result.guardrail_count,
              resolved: result.resolved_reports,
            })}
          </span>
          <button type="button" data-testid="import-result-dismiss" onClick={onDismissResult}>
            {t("import.resetResult")}
          </button>
        </div>
      ) : null}
    </>
  );
}

/** Admin view for fetching a guardrails release by tag or uploading a catalog JSON file. */
export function AdminImportPage({ api }: { readonly api: ForsetiApi }): ReactNode {
  const { t } = useTranslation();
  const [tag, setTag] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportVersionResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadVersions = useCallback(() => api.listVersions(), [api]);
  const versionsRes = useAsyncData(loadVersions);

  async function runImport(action: () => Promise<ImportVersionResponse>): Promise<boolean> {
    setBusy(true);
    setActionError(null);
    setResult(null);
    try {
      const imported = await action();
      setResult(imported);
      versionsRes.reload();
      return true;
    } catch (err) {
      setActionError(errorCodeOf(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleFetch(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const targetTag = tag.trim();
    const ok = await runImport(() => api.fetchVersion(targetTag));
    if (ok) {
      setTag("");
    }
  }

  async function handleUpload(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (file !== null) {
      const ok = await runImport(() => api.uploadVersion(file));
      if (ok) {
        setFile(null);
        if (fileInputRef.current !== null) {
          fileInputRef.current.value = "";
        }
      }
    }
  }

  const errorCode = actionError ?? versionsRes.errorCode;

  return (
    <section>
      <h1 data-testid="import-heading">{t("import.title")}</h1>
      <ImportStatusBanners
        errorCode={errorCode}
        result={result}
        onDismissResult={() => {
          setResult(null);
        }}
      />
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
            {busy ? t("import.importing") : t("import.fetchSubmit")}
          </button>
        </form>
      </div>
      <div className="card">
        <h2>{t("import.uploadHeading")}</h2>
        <form className="controls-row" onSubmit={(e) => void handleUpload(e)}>
          <div className="field field-grow">
            <label htmlFor="upload-file">{t("import.fileLabel")}</label>
            <input
              ref={fileInputRef}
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
            {busy ? t("import.importing") : t("import.uploadSubmit")}
          </button>
        </form>
      </div>
      <VersionsTableCard loading={versionsRes.loading} versions={versionsRes.data ?? []} />
    </section>
  );
}
