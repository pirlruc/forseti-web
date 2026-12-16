import assert from "node:assert/strict";
import { act } from "react";
import { describe, it } from "node:test";

import { App } from "../App.tsx";
import { AppLink } from "../components/AppLink.tsx";
import { ErrorBoundary } from "../components/ErrorBoundary.tsx";
import { translateFinding } from "../i18n/index.ts";
import {
  ApiError,
  type DeviationsPage as DeviationsData,
  type FacetsResponse,
  type ForsetiApi,
  type GuardrailDetailResponse,
  type GuardrailSearchPage,
  type GuardrailVersionItem,
  type ImportVersionResponse,
  type RepoDetailResponse,
  type RepoSummary,
  type ReportDiffResponse,
  type UserView,
} from "../api/client.ts";
import { AdminImportPage } from "../pages/AdminImportPage.tsx";
import { DeviationsPage } from "../pages/DeviationsPage.tsx";
import { GuardrailDetailPage } from "../pages/GuardrailDetailPage.tsx";
import { GuardrailsPage } from "../pages/GuardrailsPage.tsx";
import { RepoDetailPage } from "../pages/RepoDetailPage.tsx";
import { ReposPage } from "../pages/ReposPage.tsx";
import {
  anchorByTestId,
  byTestId,
  clickElement,
  flushUi,
  inputByTestId,
  renderElement,
  selectByTestId,
  setInputValue,
} from "../test/render.ts";

const ADMIN_USER: UserView = {
  id: "00000000-0000-0000-0000-000000000001",
  username: "admin",
  display_name: "Admin",
};

const VERSIONS: readonly GuardrailVersionItem[] = [
  {
    id: 1,
    tag: "0.0.0-synthetic",
    commit_sha: "1".repeat(40),
    index_sha256: "2".repeat(64),
    imported_at: "2026-12-08T00:00:00Z",
    is_latest: true,
  },
];

const FACETS: FacetsResponse = {
  version_tag: "0.0.0-synthetic",
  packs: [{ value: "python", count: 2 }],
  kinds: [{ value: "language", count: 2 }],
  languages: [{ value: "python", count: 2 }],
  categories: [{ value: "TEST", count: 1 }],
};

const RULE_ITEM = {
  id: 10,
  gid: "PY-TEST-002",
  version_tag: "0.0.0-synthetic",
  pack_dir: "python",
  kind: "language",
  prefix: "PY",
  category: "TEST",
  section: "Synthetic Coverage",
  text: "Synthetic coverage rule.",
  rationale: "Synthetic rationale.",
  languages: ["python"],
  deprecated: false,
  source_path: "python/guardrails.md",
  source_line: 12,
  rank: 0.9,
};

const DEPRECATED_ITEM = {
  ...RULE_ITEM,
  id: 11,
  gid: "SYN-DEP-001",
  deprecated: true,
};

const DETAIL_DATA: GuardrailDetailResponse = {
  guardrail: RULE_ITEM,
  thresholds: [
    { pack_dir: "python", key: "branch_coverage", default_value: "95", gid: "PY-TEST-002" },
  ],
  current_deviations: [
    {
      repo_full_name: "pirlruc/demo",
      report_id: 2,
      report_tag: "v0.2.0",
      key: "branch_coverage",
      org_default: "95",
      repo_value: "90",
      why: "Temporary exemption",
      owner: "pirlruc",
      epic: "DEMO-001",
      review: "2027-01-01",
      findings: ["review_due_30d"],
    },
  ],
  history: [
    {
      version_tag: "0.0.0-synthetic",
      commit_sha: "1".repeat(40),
      section: "Synthetic Coverage",
      text: "Synthetic coverage rule.",
      rationale: "Synthetic rationale.",
      deprecated: false,
      source_path: "python/guardrails.md",
      source_line: 12,
    },
  ],
};

const DEMO_REPO: RepoSummary = {
  id: 1,
  github_repository_id: "1001",
  full_name: "pirlruc/demo",
  first_seen: "2026-12-01T00:00:00Z",
  last_report_at: "2026-12-08T00:00:00Z",
  latest_report_id: 2,
  latest_status: "accepted",
  latest_tag: "v0.2.0",
  deviation_count: 1,
  findings_count: 1,
};

const REPO_DETAIL: RepoDetailResponse = {
  repo: DEMO_REPO,
  reports: [
    {
      id: 2,
      repo_full_name: "pirlruc/demo",
      tag: "v0.2.0",
      sha: "b".repeat(40),
      ref: "refs/tags/v0.2.0",
      workflow_ref: "pirlruc/demo/.github/workflows/release.yml@refs/tags/v0.2.0",
      run_id: "20",
      run_attempt: "1",
      guardrails_commit: "1".repeat(40),
      status: "accepted",
      received_at: "2026-12-08T00:00:00Z",
      deviation_count: 1,
      findings_count: 1,
    },
    {
      id: 1,
      repo_full_name: "pirlruc/demo",
      tag: "v0.1.0",
      sha: "a".repeat(40),
      ref: "refs/tags/v0.1.0",
      workflow_ref: "pirlruc/demo/.github/workflows/release.yml@refs/tags/v0.1.0",
      run_id: "10",
      run_attempt: "1",
      guardrails_commit: null,
      status: "pending_version",
      received_at: "2026-12-07T00:00:00Z",
      deviation_count: 1,
      findings_count: 0,
    },
  ],
};

const DIFF_DATA: ReportDiffResponse = {
  base_report_id: 1,
  base_tag: "v0.1.0",
  target_report_id: 2,
  target_tag: "v0.2.0",
  added: [
    {
      id: 9,
      gid: "DOC-TEST-001",
      key: null,
      org_default: null,
      repo_value: null,
      why: "Added item",
      owner: "pirlruc",
      epic: "DEMO-002",
      approved_by: null,
      review: "2027-02-01",
      details: null,
      findings: [],
    },
  ],
  removed: [
    {
      id: 8,
      gid: "SYN-DEP-001",
      key: null,
      org_default: null,
      repo_value: null,
      why: "Removed item",
      owner: "pirlruc",
      epic: "DEMO-000",
      approved_by: null,
      review: "2026-10-01",
      details: null,
      findings: ["deprecated_id"],
    },
  ],
  changed: [
    {
      gid: "PY-TEST-002",
      key: "branch_coverage",
      before: {
        id: 7,
        gid: "PY-TEST-002",
        key: "branch_coverage",
        org_default: "95",
        repo_value: "88",
        why: "Old",
        owner: "pirlruc",
        epic: "DEMO-001",
        approved_by: null,
        review: "2027-01-01",
        details: null,
        findings: [],
      },
      after: {
        id: 10,
        gid: "PY-TEST-002",
        key: "branch_coverage",
        org_default: "95",
        repo_value: "90",
        why: "New",
        owner: "pirlruc",
        epic: "DEMO-001",
        approved_by: null,
        review: "2027-01-01",
        details: null,
        findings: [],
      },
      changed_fields: ["repo_value"],
    },
  ],
};

const DEVIATIONS_PAGE: DeviationsData = {
  items: [
    {
      id: 100,
      report_id: 2,
      repo_full_name: "pirlruc/demo",
      report_tag: "v0.2.0",
      report_received_at: "2026-12-08T00:00:00Z",
      report_status: "accepted",
      gid: "PY-TEST-002",
      key: "branch_coverage",
      org_default: "95",
      repo_value: "90",
      why: "Temporary exemption",
      owner: "pirlruc",
      epic: "DEMO-001",
      approved_by: "Engineering Lead",
      review: "2027-01-01",
      details: null,
      findings: ["review_due_30d"],
    },
  ],
  next_cursor: "dev-c2",
  total: 1,
};

const IMPORT_RESULT: ImportVersionResponse = {
  version_id: 2,
  tag: "0.0.1-synthetic",
  commit_sha: "2".repeat(40),
  index_sha256: "3".repeat(64),
  created: true,
  guardrail_count: 1,
  resolved_reports: 1,
};

function makeApi(overrides: Partial<ForsetiApi> = {}): ForsetiApi {
  return {
    me: () => Promise.resolve(ADMIN_USER),
    login: () => Promise.resolve(ADMIN_USER),
    logout: () => Promise.resolve(),
    listVersions: () => Promise.resolve(VERSIONS),
    listPacks: () => Promise.resolve([{ dir: "python", kind: "language", languages: ["python"], prefix: "PY", title: "Python" }]),
    listCategories: () => Promise.resolve([{ token: "testing", label: "Testing" }]),
    searchGuardrails: (p): Promise<GuardrailSearchPage> =>
      Promise.resolve({
        version_tag: "0.0.0-synthetic",
        items: p.cursor === "c2" ? [DEPRECATED_ITEM] : [RULE_ITEM],
        next_cursor: p.cursor === "c2" ? null : "c2",
        total: 2,
      }),
    getFacets: () => Promise.resolve(FACETS),
    getGuardrail: () => Promise.resolve(DETAIL_DATA),
    listRepos: () => Promise.resolve([DEMO_REPO]),
    getRepo: () => Promise.resolve(REPO_DETAIL),
    getReportDetail: (id) =>
      Promise.resolve({
        id,
        repo_full_name: "pirlruc/demo",
        tag: "v0.2.0",
        ref: "refs/tags/v0.2.0",
        status: "accepted",
        guardrails_commit: "1".repeat(40),
        guardrails_version_tag: "0.0.0-synthetic",
        run_id: "1",
        run_attempt: "1",
        sha: "0".repeat(40),
        workflow_ref: "refs/heads/main",
        received_at: "2026-12-08T00:00:00Z",
        deviations: [],
      }),
    diffReports: () => Promise.resolve(DIFF_DATA),
    listDeviations: (p) =>
      Promise.resolve(
        p.cursor === "dev-c2" ? { items: [], next_cursor: null, total: 1 } : DEVIATIONS_PAGE,
      ),
    fetchVersion: () => Promise.resolve(IMPORT_RESULT),
    uploadVersion: () => Promise.resolve(IMPORT_RESULT),
    ...overrides,
  };
}

const LOGIN_PATH = "/login";
const EMPTY_SEARCH = "";
const RULE_GID = "PY-TEST-002";
const MISSING_GID = "MISSING";
const OWNER_NAME = "pirlruc";
const ALPHA_REPO: RepoSummary = {
  ...DEMO_REPO,
  id: 2,
  full_name: "pirlruc/alpha",
  deviation_count: 5,
  findings_count: 2,
  last_report_at: "2026-12-10T00:00:00Z",
};
const FIRST_REPORT = REPO_DETAIL.reports[0];
const FIRST_DEVIATION = DEVIATIONS_PAGE.items[0];
const DUE_SEARCH = "?tab=review_due_30d";
const FACET_SEARCH = "?pack=python&kind=rule&language=python&category=testing";
const NOT_FOUND_CODE = "not_found";
const UNKNOWN_CODE = "unknown";
const UNAUTH_CODE = "unauthenticated";
const REPOS_PATH = "/repos";
const REPO_DEMO_PATH = "/repos/pirlruc/demo";
const REPOS_TEXT = "Repos";
const DEMO_NAME = "demo";
const MISSING_NAME = "missing";
const TEST_TODAY = new Date("2026-12-08T00:00:00Z");

void describe("Forseti SPA routes and components (APP-I18N-002)", () => {
  void it("handles login failure, login success, full nav journey, popstate, and logout", async () => {
    let attempts = 0;
    const api = makeApi({
      me: () => Promise.reject(new ApiError(401, "unauthenticated")),
      login: () => {
        attempts += 1;
        if (attempts === 1) {
          return Promise.reject(new ApiError(401, "invalid_credentials"));
        }
        return Promise.resolve(ADMIN_USER);
      },
    });
    const view = await renderElement(<App api={api} initialPath={LOGIN_PATH} debounceMs={0} />);
    await setInputValue(inputByTestId(view.container, "login-username"), "admin");
    await setInputValue(inputByTestId(view.container, "login-password"), "wrong");
    await clickElement(byTestId(view.container, "login-submit"));
    assert.ok(byTestId(view.container, "login-error").textContent.length > 0);

    await setInputValue(inputByTestId(view.container, "login-password"), "correct");
    await clickElement(byTestId(view.container, "login-submit"));
    assert.ok(byTestId(view.container, "guardrails-heading"));

    await clickElement(byTestId(view.container, "guardrail-link-PY-TEST-002"));
    assert.equal(byTestId(view.container, "detail-gid").textContent, "PY-TEST-002");
    assert.ok(
      anchorByTestId(view.container, "guardrail-source-link").href.includes(
        "python/guardrails.md#L12",
      ),
    );
    await clickElement(byTestId(view.container, "deviating-repo-pirlruc/demo"));
    assert.equal(byTestId(view.container, "repo-detail-heading").textContent, "pirlruc/demo");
    assert.ok(byTestId(view.container, "diff-added"));
    assert.ok(byTestId(view.container, "diff-removed"));
    assert.ok(byTestId(view.container, "diff-changed"));

    await clickElement(byTestId(view.container, "nav-repos"));
    assert.ok(byTestId(view.container, "repo-link-pirlruc/demo"));
    await clickElement(byTestId(view.container, "nav-deviations"));
    assert.ok(byTestId(view.container, "deviations-table"));
    await clickElement(byTestId(view.container, "nav-admin-import"));
    assert.ok(byTestId(view.container, "import-heading"));
    await clickElement(byTestId(view.container, "brand-link"));
    assert.ok(byTestId(view.container, "guardrails-heading"));

    await act(async () => {
      window.history.pushState(null, "", "/repos");
      window.dispatchEvent(new PopStateEvent("popstate"));
      await Promise.resolve();
    });
    await flushUi();
    assert.ok(byTestId(view.container, "repos-heading"));

    await clickElement(byTestId(view.container, "nav-logout"));
    assert.ok(byTestId(view.container, "login-heading"));
    await view.unmount();
  });

  void it("exercises guardrails search, facets, filters, load-more, empty state, and errors", async () => {
    const api = makeApi();
    const noop = () => undefined;
    const view = await renderElement(
      <GuardrailsPage
        api={api}
        initialSearch={EMPTY_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    await setInputValue(inputByTestId(view.container, "search-input"), "coverage");
    await setInputValue(selectByTestId(view.container, "version-select"), "0.0.0-synthetic");
    await setInputValue(selectByTestId(view.container, "version-select"), "");
    await setInputValue(selectByTestId(view.container, "deprecated-select"), "active");
    await setInputValue(selectByTestId(view.container, "deprecated-select"), "deprecated");
    await setInputValue(selectByTestId(view.container, "deprecated-select"), "all");
    await clickElement(byTestId(view.container, "facet-kind-language"));
    await clickElement(byTestId(view.container, "facet-pack-python"));
    await clickElement(byTestId(view.container, "facet-language-python"));
    await clickElement(byTestId(view.container, "facet-category-TEST"));
    await clickElement(byTestId(view.container, "load-more"));
    assert.ok(byTestId(view.container, "guardrail-card-SYN-DEP-001"));
    await clickElement(byTestId(view.container, "clear-filters"));
    await view.unmount();

    const loadErrApi = makeApi({
      searchGuardrails: (p) =>
        p.cursor !== null && p.cursor !== undefined
          ? Promise.reject(new ApiError(500, "invalid_cursor"))
          : Promise.resolve({
              version_tag: "0.0.0-synthetic",
              items: [RULE_ITEM],
              next_cursor: "c2",
              total: 1,
            }),
    });
    const loadErrView = await renderElement(
      <GuardrailsPage
        api={loadErrApi}
        initialSearch={EMPTY_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    await clickElement(byTestId(loadErrView.container, "load-more"));
    assert.ok(byTestId(loadErrView.container, "guardrails-error"));
    await loadErrView.unmount();

    const emptyApi = makeApi({
      searchGuardrails: () =>
        Promise.resolve({ version_tag: null, items: [], next_cursor: null, total: 0 }),
      listVersions: () => Promise.reject(new ApiError(500, "unknown")),
    });
    const emptyView = await renderElement(
      <GuardrailsPage
        api={emptyApi}
        initialSearch={EMPTY_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    assert.ok(byTestId(emptyView.container, "guardrails-empty"));
    await emptyView.unmount();

    const errApi = makeApi({
      searchGuardrails: () => Promise.reject(new ApiError(500, "upstream_error")),
    });
    const errView = await renderElement(
      <GuardrailsPage
        api={errApi}
        initialSearch={EMPTY_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    assert.ok(byTestId(errView.container, "guardrails-error"));
    await errView.unmount();
  });

  void it("covers detail, repos, repo diff, deviations, and admin import edge and error states", async () => {
    const noop = () => undefined;
    const emptyDetailApi = makeApi({
      getGuardrail: () =>
        Promise.resolve({
          guardrail: { ...RULE_ITEM, rationale: null },
          thresholds: [],
          current_deviations: [],
          history: [],
        }),
    });
    const emptyDetail = await renderElement(
      <GuardrailDetailPage api={emptyDetailApi} gid={RULE_GID} version={null} onNavigate={noop} />,
    );
    assert.ok(byTestId(emptyDetail.container, "detail-no-deviations"));
    await clickElement(byTestId(emptyDetail.container, "detail-back"));
    await emptyDetail.unmount();

    const errDetailApi = makeApi({
      getGuardrail: () => Promise.reject(new ApiError(404, "not_found")),
    });
    const errDetail = await renderElement(
      <GuardrailDetailPage api={errDetailApi} gid={MISSING_GID} version={null} onNavigate={noop} />,
    );
    assert.ok(byTestId(errDetail.container, "detail-error"));
    await errDetail.unmount();

    const emptyReposApi = makeApi({ listRepos: () => Promise.resolve([]) });
    const emptyRepos = await renderElement(<ReposPage api={emptyReposApi} onNavigate={noop} />);
    assert.ok(byTestId(emptyRepos.container, "repos-empty"));
    await emptyRepos.unmount();

    const cleanRepo: RepoSummary = { ...DEMO_REPO, latest_tag: null, findings_count: 0 };
    const cleanRepos = await renderElement(
      <ReposPage api={makeApi({ listRepos: () => Promise.resolve([cleanRepo]) })} onNavigate={noop} />,
    );
    await clickElement(byTestId(cleanRepos.container, "repo-link-pirlruc/demo"));
    await cleanRepos.unmount();

    const errReposApi = makeApi({ listRepos: () => Promise.reject(new ApiError(500, "unknown")) });
    const errRepos = await renderElement(<ReposPage api={errReposApi} onNavigate={noop} />);
    assert.ok(byTestId(errRepos.container, "repos-error"));
    await errRepos.unmount();

    const emptyDiffApi = makeApi({
      diffReports: () =>
        Promise.resolve({
          base_report_id: 1,
          base_tag: "v0.1.0",
          target_report_id: 2,
          target_tag: "v0.2.0",
          added: [],
          removed: [],
          changed: [],
        }),
    });
    const emptyDiff = await renderElement(
      <RepoDetailPage api={emptyDiffApi} owner={OWNER_NAME} name={DEMO_NAME} onNavigate={noop} />,
    );
    assert.ok(byTestId(emptyDiff.container, "diff-empty"));
    await setInputValue(selectByTestId(emptyDiff.container, "diff-baseline-select"), "2");
    await setInputValue(selectByTestId(emptyDiff.container, "diff-target-select"), "1");
    await clickElement(byTestId(emptyDiff.container, "repo-detail-back"));
    await emptyDiff.unmount();

    const zeroReportsRepo = await renderElement(
      <RepoDetailPage
        api={makeApi({ getRepo: () => Promise.resolve({ repo: DEMO_REPO, reports: [] }) })}
        owner={OWNER_NAME}
        name={DEMO_NAME}
        onNavigate={noop}
      />,
    );
    assert.ok(byTestId(zeroReportsRepo.container, "repo-reports-table"));
    await zeroReportsRepo.unmount();

    const diffErrApi = makeApi({
      diffReports: () => Promise.reject(new ApiError(500, "upstream_error")),
    });
    const diffErrRepo = await renderElement(
      <RepoDetailPage api={diffErrApi} owner={OWNER_NAME} name={DEMO_NAME} onNavigate={noop} />,
    );
    assert.ok(byTestId(diffErrRepo.container, "repo-detail-error"));
    await diffErrRepo.unmount();

    const errRepoApi = makeApi({ getRepo: () => Promise.reject(new ApiError(404, "not_found")) });
    const errRepo = await renderElement(
      <RepoDetailPage api={errRepoApi} owner={OWNER_NAME} name={MISSING_NAME} onNavigate={noop} />,
    );
    assert.ok(byTestId(errRepo.container, "repo-detail-error"));
    await errRepo.unmount();

    const devView = await renderElement(
      <DeviationsPage api={makeApi()} today={TEST_TODAY} onNavigate={noop} />,
    );
    const devLinks = devView.container.querySelectorAll("a");
    for (const link of devLinks) {
      await clickElement(link);
    }
    await clickElement(byTestId(devView.container, "deviations-load-more"));
    await clickElement(byTestId(devView.container, "tab-review-expired"));
    await clickElement(byTestId(devView.container, "tab-review-due-30d"));
    await clickElement(byTestId(devView.container, "tab-all"));
    await setInputValue(selectByTestId(devView.container, "finding-select"), "missing_epic");
    await setInputValue(selectByTestId(devView.container, "finding-select"), "");
    await devView.unmount();

    const devLoadErrApi = makeApi({
      listDeviations: (p) =>
        p.cursor !== null && p.cursor !== undefined
          ? Promise.reject(new ApiError(500, "invalid_cursor"))
          : Promise.resolve(DEVIATIONS_PAGE),
    });
    const devLoadErr = await renderElement(<DeviationsPage api={devLoadErrApi} onNavigate={noop} />);
    await clickElement(byTestId(devLoadErr.container, "deviations-load-more"));
    assert.ok(byTestId(devLoadErr.container, "deviations-error"));
    await devLoadErr.unmount();

    const emptyDev = await renderElement(
      <DeviationsPage
        api={makeApi({
          listDeviations: () => Promise.resolve({ items: [], next_cursor: null, total: 0 }),
        })}
        onNavigate={noop}
      />,
    );
    assert.ok(byTestId(emptyDev.container, "deviations-empty"));
    await emptyDev.unmount();

    const errDevApi = makeApi({
      listDeviations: () => Promise.reject(new ApiError(500, "unknown")),
    });
    const errDev = await renderElement(<DeviationsPage api={errDevApi} onNavigate={noop} />);
    assert.ok(byTestId(errDev.container, "deviations-error"));
    await errDev.unmount();

    const importView = await renderElement(<AdminImportPage api={makeApi()} />);
    await setInputValue(inputByTestId(importView.container, "fetch-tag-input"), "0.0.1-synthetic");
    await clickElement(byTestId(importView.container, "fetch-tag-submit"));
    assert.ok(byTestId(importView.container, "import-result"));
    const fileInput = inputByTestId(importView.container, "upload-file-input");
    const fakeFile = new File(["{}"], "synthetic.json", { type: "application/json" });
    await act(async () => {
      Object.defineProperty(fileInput, "files", {
        value: { item: () => fakeFile, length: 1, 0: fakeFile },
        configurable: true,
      });
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await flushUi();
    await clickElement(byTestId(importView.container, "upload-submit"));
    assert.ok(byTestId(importView.container, "import-result"));
    await importView.unmount();

    const errImportApi = makeApi({
      listVersions: () => Promise.reject(new ApiError(500, "token_not_configured")),
      fetchVersion: () => Promise.reject(new ApiError(503, "token_not_configured")),
      uploadVersion: () => Promise.reject(new ApiError(422, "schema_invalid")),
    });
    const errImport = await renderElement(<AdminImportPage api={errImportApi} />);
    assert.ok(byTestId(errImport.container, "import-error"));
    await setInputValue(inputByTestId(errImport.container, "fetch-tag-input"), "bad");
    await clickElement(byTestId(errImport.container, "fetch-tag-submit"));
    assert.ok(byTestId(errImport.container, "import-error"));
    const errFileInput = inputByTestId(errImport.container, "upload-file-input");
    await act(async () => {
      Object.defineProperty(errFileInput, "files", {
        value: { item: () => fakeFile, length: 1, 0: fakeFile },
        configurable: true,
      });
      errFileInput.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });
    await flushUi();
    await clickElement(byTestId(errImport.container, "upload-submit"));
    assert.ok(byTestId(errImport.container, "import-error"));
    await errImport.unmount();

    // Unmount-before-settle cancellation and non-ApiError branches for useAsyncData.
    let resolvePending: ((v: readonly RepoSummary[]) => void) | undefined;
    let rejectPending: ((e: Error) => void) | undefined;
    const pendingSuccess = await renderElement(
      <ReposPage
        api={makeApi({
          listRepos: () =>
            new Promise((resolve) => {
              resolvePending = resolve;
            }),
        })}
        onNavigate={noop}
      />,
    );
    await pendingSuccess.unmount();
    resolvePending?.([]);

    const pendingFail = await renderElement(
      <ReposPage
        api={makeApi({
          listRepos: () =>
            new Promise((_resolve, reject) => {
              rejectPending = reject;
            }),
        })}
        onNavigate={noop}
      />,
    );
    await pendingFail.unmount();
    rejectPending?.(new Error("cancelled"));

    const plainErrApi = makeApi({
      listRepos: () => Promise.reject(new Error("plain failure")),
    });
    const nonApiErr = await renderElement(<ReposPage api={plainErrApi} onNavigate={noop} />);
    assert.ok(byTestId(nonApiErr.container, "repos-error"));
    await nonApiErr.unmount();

    window.history.replaceState(null, "", "/guardrails");
    const defaultPathApp = await renderElement(<App api={makeApi()} debounceMs={0} />);
    assert.ok(byTestId(defaultPathApp.container, "guardrails-heading"));
    await clickElement(byTestId(defaultPathApp.container, "theme-toggle"));
    assert.equal(document.documentElement.dataset.theme, "dark");
    await clickElement(byTestId(defaultPathApp.container, "theme-toggle"));
    assert.equal(document.documentElement.dataset.theme, "light");
    await defaultPathApp.unmount();
    window.localStorage.setItem("forseti-theme", "dark");
    const darkThemeApp = await renderElement(<App api={makeApi()} debounceMs={0} />);
    assert.equal(document.documentElement.dataset.theme, "dark");
    await darkThemeApp.unmount();
    window.localStorage.removeItem("forseti-theme");
  });

  void it("covers Wave 2 UX: AppLink modifier click, ErrorBoundary, Repos search/sort, RepoDetail modal/diff, Deviations filters, Import dismiss", async () => {
    const noop = () => undefined;
    const navigated: string[] = [];
    const linkView = await renderElement(
      <AppLink
        href="/repos"
        data-testid="mod-link"
        onNavigate={(p) => {
          navigated.push(p);
        }}
      >
        {REPOS_TEXT}
      </AppLink>,
    );
    await act(async () => {
      anchorByTestId(linkView.container, "mod-link").dispatchEvent(
        new window.MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }),
      );
      await Promise.resolve();
    });
    assert.equal(navigated.length, 0);
    await linkView.unmount();

    function Boom(): never {
      throw new Error("boom");
    }
    const origErr = console.error;
    console.error = () => undefined;
    try {
      const ebView = await renderElement(
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>,
      );
      assert.ok(byTestId(ebView.container, "error-boundary"));
      const reloadBtn = byTestId(ebView.container, "error-boundary").querySelector("button");
      assert.ok(reloadBtn !== null);
      await clickElement(reloadBtn);
      await ebView.unmount();
    } finally {
      console.error = origErr;
    }

    const reposListApi = makeApi({
      listRepos: () => Promise.resolve([DEMO_REPO, ALPHA_REPO]),
    });
    const reposView = await renderElement(<ReposPage api={reposListApi} onNavigate={noop} />);
    await setInputValue(selectByTestId(reposView.container, "repos-sort"), "deviations");
    await setInputValue(selectByTestId(reposView.container, "repos-sort"), "findings");
    await setInputValue(selectByTestId(reposView.container, "repos-sort"), "recent");
    await setInputValue(selectByTestId(reposView.container, "repos-sort"), "name");
    await setInputValue(inputByTestId(reposView.container, "repos-search"), "alpha");
    assert.ok(byTestId(reposView.container, "repo-row-pirlruc/alpha"));
    await setInputValue(inputByTestId(reposView.container, "repos-search"), "nonexistent");
    assert.ok(byTestId(reposView.container, "repos-empty-filtered"));
    await reposView.unmount();

    assert.ok(FIRST_REPORT !== undefined && FIRST_DEVIATION !== undefined);
    const singleReportDetail: RepoDetailResponse = {
      repo: DEMO_REPO,
      reports: [FIRST_REPORT],
    };
    const singleReportApi = makeApi({
      getRepo: () => Promise.resolve(singleReportDetail),
      getReportDetail: () =>
        Promise.resolve({
          id: 2,
          repo_full_name: "pirlruc/demo",
          tag: "v0.2.0",
          ref: "refs/tags/v0.2.0",
          status: "accepted",
          guardrails_commit: "1".repeat(40),
          guardrails_version_tag: "0.0.0-synthetic",
          run_id: "1",
          run_attempt: "1",
          sha: "0".repeat(40),
          workflow_ref: "refs/heads/main",
          received_at: "2026-12-08T00:00:00Z",
          deviations: [FIRST_DEVIATION],
        }),
    });
    const singleRepoView = await renderElement(
      <RepoDetailPage api={singleReportApi} owner={OWNER_NAME} name="demo" onNavigate={noop} />,
    );
    assert.ok(byTestId(singleRepoView.container, "diff-single-report"));
    await clickElement(byTestId(singleRepoView.container, "inspect-report-v0.2.0"));
    assert.ok(byTestId(singleRepoView.container, "report-detail-modal"));
    await clickElement(byTestId(singleRepoView.container, "close-report-detail"));
    await singleRepoView.unmount();

    const changedDiff: ReportDiffResponse = {
      ...DIFF_DATA,
      changed: [
        {
          gid: "PY-TEST-002",
          key: "branch_coverage",
          changed_fields: ["repo_value", "details"],
          before: FIRST_DEVIATION,
          after: { ...FIRST_DEVIATION, repo_value: "92", details: "ok" },
        },
      ],
    };
    const diffFailApi = makeApi({
      diffReports: () => Promise.resolve(changedDiff),
      getReportDetail: () => Promise.reject(new ApiError(404, NOT_FOUND_CODE)),
    });
    const diffView = await renderElement(
      <RepoDetailPage api={diffFailApi} owner={OWNER_NAME} name="demo" onNavigate={noop} />,
    );
    assert.ok(byTestId(diffView.container, "diff-changed"));
    await clickElement(byTestId(diffView.container, "inspect-report-v0.2.0"));
    assert.ok(byTestId(diffView.container, "report-detail-modal"));
    await diffView.unmount();

    const syncedUrls: string[] = [];
    const devFilterView = await renderElement(
      <DeviationsPage
        api={makeApi()}
        initialSearch={DUE_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={(s) => {
          syncedUrls.push(s);
        }}
      />,
    );
    await setInputValue(inputByTestId(devFilterView.container, "deviations-repo-input"), "pirlruc/demo");
    await setInputValue(inputByTestId(devFilterView.container, "deviations-gid-input"), "PY-TEST-002");
    await setInputValue(selectByTestId(devFilterView.container, "deviations-sort-select"), "review_desc");
    assert.ok(syncedUrls.some((u) => u.includes("sort=review_desc")));
    await devFilterView.unmount();

    const idemImport = await renderElement(
      <AdminImportPage
        api={makeApi({
          fetchVersion: () => Promise.resolve({ ...IMPORT_RESULT, created: false }),
        })}
      />,
    );
    await setInputValue(inputByTestId(idemImport.container, "fetch-tag-input"), "0.0.1-synthetic");
    await clickElement(byTestId(idemImport.container, "fetch-tag-submit"));
    assert.ok(byTestId(idemImport.container, "import-result"));
    await clickElement(byTestId(idemImport.container, "import-result-dismiss"));
    await idemImport.unmount();

    const gpView = await renderElement(
      <GuardrailsPage
        api={makeApi()}
        initialSearch={FACET_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    await clickElement(byTestId(gpView.container, "facets-toggle"));
    await clickElement(byTestId(gpView.container, "chip-pack-python"));
    await clickElement(byTestId(gpView.container, "chip-kind-rule"));
    await gpView.unmount();
    assert.equal(translateFinding("custom_finding"), "custom_finding");

    let resolveSecondPage: ((v: GuardrailSearchPage) => void) | undefined;
    const slowMoreApi = makeApi({
      searchGuardrails: (p) =>
        p.cursor === "c2"
          ? new Promise((resolve) => {
              resolveSecondPage = resolve;
            })
          : Promise.resolve({
              version_tag: "0.0.0-synthetic",
              items: [RULE_ITEM],
              next_cursor: "c2",
              total: 2,
            }),
    });
    const slowMoreView = await renderElement(
      <GuardrailsPage
        api={slowMoreApi}
        initialSearch={EMPTY_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    const loadMoreBtn = byTestId(slowMoreView.container, "load-more");
    await act(async () => {
      loadMoreBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      loadMoreBtn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      await Promise.resolve();
    });
    resolveSecondPage?.({
      version_tag: "0.0.0-synthetic",
      items: [DEPRECATED_ITEM],
      next_cursor: null,
      total: 2,
    });
    await flushUi();
    await slowMoreView.unmount();

    const errMeApi = makeApi({
      me: () => Promise.reject(new ApiError(500, UNKNOWN_CODE)),
    });
    const errMeView = await renderElement(
      <App api={errMeApi} initialPath={REPOS_PATH} debounceMs={0} />,
    );
    assert.ok(byTestId(errMeView.container, "auth-error"));
    await clickElement(byTestId(errMeView.container, "auth-retry"));
    await errMeView.unmount();

    const deepLinkApi = makeApi({
      me: () => Promise.reject(new ApiError(401, UNAUTH_CODE)),
    });
    const deepLinkApp = await renderElement(
      <App api={deepLinkApi} initialPath={REPO_DEMO_PATH} debounceMs={0} />,
    );
    await setInputValue(inputByTestId(deepLinkApp.container, "login-username"), "admin");
    await setInputValue(inputByTestId(deepLinkApp.container, "login-password"), "secret");
    await clickElement(byTestId(deepLinkApp.container, "login-submit"));
    assert.ok(byTestId(deepLinkApp.container, "repo-detail-heading"));
    await act(async () => {
      window.dispatchEvent(new window.CustomEvent("forseti:unauthorized"));
      await Promise.resolve();
    });
    await flushUi();
    assert.ok(byTestId(deepLinkApp.container, "login-heading"));
    await deepLinkApp.unmount();

    const loginPath = "/login";
    const authedLoginApp = await renderElement(
      <App api={makeApi()} initialPath={loginPath} debounceMs={0} />,
    );
    assert.ok(byTestId(authedLoginApp.container, "guardrails-heading"));
    await authedLoginApp.unmount();

    const nullTagRepo: RepoSummary = { ...ALPHA_REPO, latest_tag: null, latest_status: null };
    const nullTagView = await renderElement(
      <ReposPage api={makeApi({ listRepos: () => Promise.resolve([nullTagRepo]) })} onNavigate={noop} />,
    );
    assert.ok(byTestId(nullTagView.container, "repos-table"));
    await nullTagView.unmount();
  });
});
