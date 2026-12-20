/** Synthetic API data and an in-memory API double shared by the page tests (A1: no real catalog text). */

import type {
  DeviationsPage as DeviationsData,
  FacetsResponse,
  ForsetiApi,
  GuardrailDetailResponse,
  GuardrailSearchPage,
  GuardrailVersionItem,
  ImportVersionResponse,
  RepoDetailResponse,
  RepoSummary,
  ReportDiffResponse,
  UserView,
} from "../api/client.ts";

/** Synthetic test data. */
export const ADMIN_USER: UserView = {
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

/** Synthetic test data. */
export const RULE_ITEM = {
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

/** Synthetic test data. */
export const DEPRECATED_ITEM = {
  ...RULE_ITEM,
  id: 11,
  gid: "SYN-DEP-001",
  deprecated: true,
};

/** Synthetic test data. */
export const DETAIL_DATA: GuardrailDetailResponse = {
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

/** Synthetic test data. */
export const DEMO_REPO: RepoSummary = {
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

/** Synthetic test data. */
export const REPO_DETAIL: RepoDetailResponse = {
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

/** Synthetic test data. */
export const DIFF_DATA: ReportDiffResponse = {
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

/** Synthetic test data. */
export const DEVIATIONS_PAGE: DeviationsData = {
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

/** Synthetic test data. */
export const IMPORT_RESULT: ImportVersionResponse = {
  version_id: 2,
  tag: "0.0.1-synthetic",
  commit_sha: "2".repeat(40),
  index_sha256: "3".repeat(64),
  created: true,
  guardrail_count: 1,
  resolved_reports: 1,
};

/** Build an in-memory API double, with per-test overrides. */
export function makeApi(overrides: Partial<ForsetiApi> = {}): ForsetiApi {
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
