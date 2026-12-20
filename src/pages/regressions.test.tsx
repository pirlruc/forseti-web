import assert from "node:assert/strict";
import { act } from "react";
import { describe, it } from "node:test";

import {
  ApiError,
  readCsrfToken,
  type GuardrailSearchPage,
  type ReportDetailResponse,
} from "../api/client.ts";
import { ensureI18n, translateError, translateFinding } from "../i18n/index.ts";
import { deviationQueryForState, INITIAL_DEVIATIONS_STATE } from "../state/reducer.ts";
import { mergeCursorPage } from "../state/useAsyncData.ts";
import {
  DEPRECATED_ITEM,
  DETAIL_DATA,
  DEVIATIONS_PAGE,
  makeApi,
  REPO_DETAIL,
  RULE_ITEM,
} from "../test/fixtures.ts";
import {
  byTestId,
  clickElement,
  flushUi,
  inputByTestId,
  renderElement,
  selectByTestId,
  setInputValue,
} from "../test/render.ts";
import { AdminImportPage } from "./AdminImportPage.tsx";
import { DeviationsPage } from "./DeviationsPage.tsx";
import { GuardrailDetailPage } from "./GuardrailDetailPage.tsx";
import { GuardrailsPage } from "./GuardrailsPage.tsx";
import { RepoDetailPage } from "./RepoDetailPage.tsx";
import { ReposPage } from "./ReposPage.tsx";

ensureI18n();

const noop = () => undefined;
const NO_SEARCH = "";
const RULE_GID = "PY-TEST-002";
const OWNER = "pirlruc";
const REPO = "demo";
const FIXED_TODAY = new Date("2026-12-08T09:00:00Z");
const RAW_ISO = "2026-12-08T00:00:00Z";

function reportDetail(id: number, tag: string): ReportDetailResponse {
  return {
    id,
    repo_full_name: "pirlruc/demo",
    tag,
    ref: `refs/tags/${tag}`,
    status: "accepted",
    guardrails_commit: "1".repeat(40),
    guardrails_version_tag: "0.0.0-synthetic",
    run_id: "1",
    run_attempt: "1",
    sha: "0".repeat(40),
    workflow_ref: "refs/heads/main",
    received_at: RAW_ISO,
    deviations: [],
  };
}

async function press(el: HTMLElement, key: string): Promise<void> {
  await act(async () => {
    el.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    await Promise.resolve();
  });
  await flushUi();
}

async function settle(action: (() => void) | undefined): Promise<void> {
  await act(async () => {
    action?.();
    await Promise.resolve();
  });
  await flushUi();
}

void describe("load more", () => {
  void it("drops a page that arrives after the filters changed", async () => {
    let resolveStale: (() => void) | undefined;
    const api = makeApi({
      searchGuardrails: (p) =>
        p.cursor === "c2"
          ? new Promise<GuardrailSearchPage>((resolve) => {
              resolveStale = () => {
                resolve({
                  version_tag: "0.0.0-synthetic",
                  items: [DEPRECATED_ITEM],
                  next_cursor: null,
                  total: 2,
                });
              };
            })
          : Promise.resolve({
              version_tag: "0.0.0-synthetic",
              items: [RULE_ITEM],
              next_cursor: "c2",
              total: 2,
            }),
    });
    const view = await renderElement(
      <GuardrailsPage
        api={api}
        initialSearch={NO_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    await clickElement(byTestId(view.container, "load-more"));
    await setInputValue(inputByTestId(view.container, "search-input"), "coverage");
    const button = byTestId(view.container, "load-more");
    assert.equal(button.hasAttribute("disabled"), false);
    await settle(resolveStale);
    assert.equal(view.container.querySelector('[data-testid="guardrail-card-SYN-DEP-001"]'), null);
    assert.ok(byTestId(view.container, "load-more"));
    await view.unmount();
  });

  void it("drops an error that arrives after the filters changed", async () => {
    let rejectStale: (() => void) | undefined;
    const api = makeApi({
      listDeviations: (p) =>
        p.cursor === "dev-c2"
          ? new Promise((_resolve, reject) => {
              rejectStale = () => {
                reject(new ApiError(400, "invalid_cursor"));
              };
            })
          : Promise.resolve(DEVIATIONS_PAGE),
    });
    const view = await renderElement(
      <DeviationsPage api={api} today={FIXED_TODAY} debounceMs={0} onNavigate={noop} />,
    );
    await clickElement(byTestId(view.container, "deviations-load-more"));
    await clickElement(byTestId(view.container, "tab-review-expired"));
    await settle(rejectStale);
    assert.equal(view.container.querySelector('[data-testid="deviations-error"]'), null);
    await view.unmount();
  });

  void it("shows an item once when two pages overlap", () => {
    const merged = mergeCursorPage([{ id: 1 }, { id: 2 }], "c", [{ id: 2 }, { id: 3 }], null, null, null);
    assert.deepEqual(
      merged.items.map((item) => item.id),
      [1, 2, 3],
    );
  });
});

void describe("labels and formats", () => {
  void it("labels the default version Latest", async () => {
    const view = await renderElement(
      <GuardrailsPage
        api={makeApi()}
        initialSearch={NO_SEARCH}
        debounceMs={0}
        onNavigate={noop}
        onSyncUrl={noop}
      />,
    );
    const select = selectByTestId(view.container, "version-select");
    assert.equal(select.options.item(0)?.textContent, "Latest");
    await view.unmount();
  });

  void it("formats every timestamp", async () => {
    const pages = [
      <ReposPage key="repos" api={makeApi()} onNavigate={noop} />,
      <AdminImportPage key="import" api={makeApi()} />,
    ];
    for (const page of pages) {
      const view = await renderElement(page);
      assert.equal(view.container.textContent.includes(RAW_ISO), false);
      assert.ok(view.container.textContent.includes("2026"));
      await view.unmount();
    }
  });

  void it("shows an upcoming review as a warning and an overdue one as a problem", async () => {
    const [first] = DETAIL_DATA.current_deviations;
    assert.ok(first !== undefined);
    const api = makeApi({
      getGuardrail: () =>
        Promise.resolve({
          ...DETAIL_DATA,
          current_deviations: [{ ...first, findings: ["review_due_30d", "review_expired"] }],
        }),
    });
    const view = await renderElement(
      <GuardrailDetailPage api={api} gid={RULE_GID} version={null} onNavigate={noop} />,
    );
    const table = byTestId(view.container, "detail-deviations");
    assert.equal(table.querySelectorAll(".badge-warn").length, 1);
    assert.equal(table.querySelectorAll(".badge-danger").length, 1);
    await view.unmount();
  });

  void it("names every finding and error the API can return", () => {
    for (const code of ["deprecated_id", "threshold_mismatch", "unknown_id", "missing_epic"]) {
      assert.notEqual(translateFinding(code), code);
    }
    for (const code of [
      "version_conflict",
      "tag_mismatch",
      "invalid_request",
      "internal_error",
      "jwks_unavailable",
    ]) {
      assert.notEqual(translateError(code), translateError("unknown"));
    }
  });

  void it("gives repeated deviations their own React key", async () => {
    const [first] = DETAIL_DATA.current_deviations;
    assert.ok(first !== undefined);
    const errors: string[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(String(args[0]));
    };
    try {
      const view = await renderElement(
        <GuardrailDetailPage
          api={makeApi({
            getGuardrail: () =>
              Promise.resolve({ ...DETAIL_DATA, current_deviations: [first, first] }),
          })}
          gid={RULE_GID}
          version={null}
          onNavigate={noop}
        />,
      );
      await view.unmount();
    } finally {
      console.error = original;
    }
    assert.deepEqual(
      errors.filter((line) => line.includes("same key")),
      [],
    );
  });

  void it("reads a CSRF cookie that is not valid percent-encoding", () => {
    assert.equal(readCsrfToken("forseti_csrf=abc%ZZ"), "abc%ZZ");
  });
});

void describe("deviation tabs", () => {
  void it("leaves reviews due today out of the expired tab", () => {
    const query = deviationQueryForState(
      { ...INITIAL_DEVIATIONS_STATE, tab: "review_expired", finding: "missing_epic" },
      FIXED_TODAY,
    );
    assert.equal(query.review_before, "2026-12-07");
  });

  void it("moves between tabs with the keyboard and labels the panel", async () => {
    const view = await renderElement(
      <DeviationsPage api={makeApi()} today={FIXED_TODAY} debounceMs={0} onNavigate={noop} />,
    );
    const selected = () =>
      view.container.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute("data-testid");
    const all = byTestId(view.container, "tab-all");
    await press(all, "ArrowRight");
    assert.equal(selected(), "tab-review-expired");
    assert.equal(document.activeElement?.getAttribute("data-testid"), "tab-review-expired");
    await press(byTestId(view.container, "tab-review-expired"), "End");
    assert.equal(selected(), "tab-review-due-30d");
    await press(byTestId(view.container, "tab-review-due-30d"), "ArrowRight");
    assert.equal(selected(), "tab-all");
    await press(all, "ArrowLeft");
    assert.equal(selected(), "tab-review-due-30d");
    await press(byTestId(view.container, "tab-review-due-30d"), "Home");
    await press(all, "x");
    assert.equal(selected(), "tab-all");
    const tabs = [...view.container.querySelectorAll<HTMLElement>('[role="tab"]')];
    assert.deepEqual(
      tabs.map((tab) => tab.tabIndex),
      [0, -1, -1],
    );
    const panel = view.container.querySelector('[role="tabpanel"]');
    assert.equal(panel?.getAttribute("aria-labelledby"), all.id);
    assert.equal(all.getAttribute("aria-controls"), panel.id);
    await view.unmount();
  });
});

void describe("report inspection", () => {
  void it("keeps the report that was opened last", async () => {
    const pending = new Map<number, () => void>();
    const api = makeApi({
      getReportDetail: (id) =>
        new Promise((resolve) => {
          pending.set(id, () => {
            resolve(reportDetail(id, id === 2 ? "v0.2.0" : "v0.1.0"));
          });
        }),
    });
    const view = await renderElement(
      <RepoDetailPage api={api} owner={OWNER} name={REPO} onNavigate={noop} />,
    );
    const buttons = [...view.container.querySelectorAll<HTMLElement>("tbody button")];
    const [newest, oldest] = buttons;
    assert.ok(newest !== undefined && oldest !== undefined);
    await clickElement(newest);
    await clickElement(byTestId(view.container, "close-report-detail"));
    await clickElement(oldest);
    await settle(pending.get(1));
    await settle(pending.get(2));
    const modal = byTestId(view.container, "report-detail-modal");
    assert.ok(modal.textContent.includes("v0.1.0"));
    assert.equal(modal.textContent.includes(RAW_ISO), false);
    const label = modal.getAttribute("aria-labelledby");
    assert.ok(label !== null && modal.querySelector(`[id="${label}"]`) !== null);
    await view.unmount();
  });

  void it("gives every element on the page its own test id", async () => {
    const [latest, previous] = REPO_DETAIL.reports;
    assert.ok(latest !== undefined && previous !== undefined);
    const api = makeApi({
      getRepo: () =>
        Promise.resolve({
          ...REPO_DETAIL,
          reports: [latest, { ...previous, tag: latest.tag, sha: "c".repeat(40) }],
        }),
    });
    const view = await renderElement(
      <RepoDetailPage api={api} owner={OWNER} name={REPO} onNavigate={noop} />,
    );
    const ids = [...view.container.querySelectorAll("[data-testid]")].map((el) =>
      el.getAttribute("data-testid"),
    );
    assert.equal(new Set(ids).size, ids.length);
    const labels = [...selectByTestId(view.container, "diff-target-select").options].map(
      (option) => option.textContent,
    );
    assert.equal(new Set(labels).size, 2);
    await view.unmount();
  });
});
