import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiError, createForsetiApi, readCsrfToken } from "./client.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const ROUTES: ReadonlyArray<readonly [string, () => Response]> = [
  [
    "/api/v1/auth/me",
    () => jsonResponse({ id: 1, username: "admin", display_name: "Admin", is_active: true }),
  ],
  [
    "/api/v1/auth/login",
    () =>
      jsonResponse({
        user: { id: 1, username: "admin", display_name: "Admin", is_active: true },
      }),
  ],
  ["/api/v1/auth/logout", () => new Response(null, { status: 204 })],
  [
    "/api/v1/guardrails/facets",
    () =>
      jsonResponse({
        version_tag: "0.0.0-synthetic",
        packs: [],
        kinds: [],
        languages: [],
        categories: [],
      }),
  ],
  [
    "/api/v1/guardrails/PY-TEST-002",
    () =>
      jsonResponse({
        guardrail: { gid: "PY-TEST-002" },
        thresholds: [],
        current_deviations: [],
        history: [],
      }),
  ],
  [
    "/api/v1/guardrails",
    () => jsonResponse({ version_tag: "0.0.0-synthetic", items: [], next_cursor: null }),
  ],
  ["/api/v1/guardrail-versions", () => jsonResponse([])],
  ["/api/v1/repos/pirlruc/demo/reports", () => jsonResponse([])],
  ["/api/v1/repos/pirlruc/demo", () => jsonResponse({ id: 1, full_name: "pirlruc/demo" })],
  ["/api/v1/repos", () => jsonResponse([])],
  [
    "/api/v1/reports/2/diff",
    () =>
      jsonResponse({
        baseline_report_id: 1,
        target_report_id: 2,
        added: [],
        removed: [],
        changed: [],
      }),
  ],
  ["/api/v1/deviations", () => jsonResponse({ items: [], next_cursor: null })],
];

function routeMockResponse(url: string): Response {
  const pathname = new URL(url).pathname;
  for (const [pattern, makeResp] of ROUTES) {
    if (pathname === pattern) {
      return makeResp();
    }
  }
  return jsonResponse({
    version_id: 1,
    tag: "0.0.0-synthetic",
    commit_sha: "a".repeat(40),
    index_sha256: "b".repeat(64),
    created: true,
    guardrail_count: 1,
    resolved_reports: 0,
  });
}

void describe("readCsrfToken", () => {
  void it("reads __Host-forseti_csrf and forseti_csrf cookies", () => {
    assert.equal(readCsrfToken("a=1; __Host-forseti_csrf=tok%2B1; b=2"), "tok+1");
    assert.equal(readCsrfToken("malformed; forseti_csrf=plain-tok"), "plain-tok");
    assert.equal(readCsrfToken("other=value"), null);
  });
});

void describe("createForsetiApi", () => {
  void it("injects x-csrf-token on POST and maps all endpoints", async () => {
    const calls: { url: string; method: string; csrf: string | null }[] = [];
    const fetchImpl: typeof fetch = (input, init) => {
      const req = input instanceof Request ? input : new Request(input, init);
      calls.push({ url: req.url, method: req.method, csrf: req.headers.get("x-csrf-token") });
      return Promise.resolve(routeMockResponse(req.url));
    };

    const api = createForsetiApi({
      baseUrl: "https://forseti.test",
      fetchImpl,
      getCookie: () => "forseti_csrf=secret-csrf",
    });

    assert.equal((await api.me()).username, "admin");
    assert.equal((await api.login("admin", "pw")).username, "admin");
    await api.logout();
    assert.deepEqual(await api.listVersions(), []);
    await api.listPacks("0.0.0-synthetic");
    await api.listCategories("0.0.0-synthetic");
    await api.searchGuardrails({ q: "cov", deprecated: "active", limit: 20 });
    await api.searchGuardrails({ deprecated: "deprecated" });
    await api.getFacets({ version: "0.0.0-synthetic", q: "cov" });
    await api.getGuardrail("PY-TEST-002", "0.0.0-synthetic");
    await api.listRepos();
    const repoDetail = await api.getRepo("pirlruc", "demo");
    assert.equal(repoDetail.repo.full_name, "pirlruc/demo");
    await api.getReportDetail(2);
    await api.diffReports(2, 1);
    await api.listDeviations({ finding: "review_expired", review_before: "2026-12-08" });
    await api.fetchVersion("0.0.0-synthetic");
    await api.uploadVersion(new File(["{}"], "index.json", { type: "application/json" }));

    const postCalls = calls.filter((c) => c.method === "POST");
    assert.equal(postCalls.length, 4);
    for (const call of postCalls) {
      assert.equal(call.csrf, "secret-csrf");
    }
    const getCalls = calls.filter((c) => c.method === "GET");
    assert.ok(getCalls.every((c) => c.csrf === null));
  });

  void it("maps RFC 9457 problems, non-JSON errors, and network failures to ApiError", async () => {
    const api = createForsetiApi({
      baseUrl: "https://forseti.test",
      fetchImpl: (input) => {
        const url = input instanceof Request ? input.url : String(input);
        if (url.includes("logout")) {
          return Promise.resolve(jsonResponse({ code: "csrf_invalid", title: "Bad CSRF" }, 403));
        }
        if (url.includes("admin/guardrail-versions")) {
          return Promise.resolve(new Response("boom", { status: 500 }));
        }
        if (url.includes("repos")) {
          return Promise.reject(new TypeError("offline"));
        }
        return Promise.resolve(jsonResponse({ code: "unauthenticated" }, 401));
      },
      getCookie: () => "",
    });

    await assert.rejects(
      () => api.me(),
      (err: unknown) =>
        err instanceof ApiError && err.status === 401 && err.code === "unauthenticated",
    );
    await assert.rejects(
      () => api.logout(),
      (err: unknown) =>
        err instanceof ApiError && err.status === 403 && err.code === "csrf_invalid",
    );
    await assert.rejects(
      () => api.uploadVersion(new File(["{}"], "a.json")),
      (err: unknown) => err instanceof ApiError && err.status === 500 && err.code === "unknown",
    );
    await assert.rejects(
      () => api.listRepos(),
      (err: unknown) =>
        err instanceof ApiError && err.status === 0 && err.code === "network_error",
    );

    document.cookie = "forseti_csrf=doc-csrf";
    const defaultApi = createForsetiApi({
      fetchImpl: () =>
        Promise.resolve(jsonResponse({ code: "schema_invalid", title: "Bad schema" }, 422)),
    });
    await assert.rejects(
      () => defaultApi.uploadVersion(new File(["{}"], "b.json")),
      (err: unknown) => err instanceof ApiError && err.code === "schema_invalid",
    );

    let unauthorizedCount = 0;
    const authedApi = createForsetiApi({
      fetchImpl: () => Promise.resolve(jsonResponse({ code: "unauthenticated", title: "No" }, 401)),
      onUnauthorized: () => {
        unauthorizedCount += 1;
      },
    });
    await assert.rejects(() => authedApi.listVersions(), ApiError);
    assert.equal(unauthorizedCount, 1);
  });
});
