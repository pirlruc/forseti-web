import { expect, test } from "@playwright/test";

const ADMIN_USER = process.env.FORSETI_E2E_USER ?? "admin";
const ADMIN_PASS = process.env.FORSETI_E2E_PASS ?? "forseti-e2e-password-123";

test("full Forseti browser journey (NODE-TEST-004 / APP-I18N-002)", async ({ page }) => {
  await page.goto("/login");
  await page.getByTestId("login-username").fill(ADMIN_USER);
  await page.getByTestId("login-password").fill(ADMIN_PASS);
  await page.getByTestId("login-submit").click();

  await expect(page.getByTestId("guardrails-heading")).toBeVisible();
  await page.getByTestId("search-input").fill("coverage");
  await page.getByTestId("facet-language-python").click();
  await expect(page.getByTestId("guardrail-card-PY-TEST-002")).toBeVisible();

  await page.getByTestId("guardrail-link-PY-TEST-002").click();
  await expect(page.getByTestId("detail-gid")).toHaveText("PY-TEST-002");
  await expect(page.getByTestId("guardrail-source-link")).toHaveAttribute(
    "href",
    "https://github.com/pirlruc/guardrails/blob/0.0.0-synthetic/python/guardrails.md#L12",
  );
  await expect(page.getByTestId("deviating-repo-pirlruc/demo-consumer")).toBeVisible();

  await page.getByTestId("deviating-repo-pirlruc/demo-consumer").click();
  await expect(page.getByTestId("repo-detail-heading")).toHaveText("pirlruc/demo-consumer");
  await expect(page.getByTestId("report-row-v0.1.0")).toBeVisible();
  await expect(page.getByTestId("report-row-v0.2.0")).toBeVisible();
  await expect(page.getByTestId("diff-added")).toBeVisible();
  await expect(page.getByTestId("diff-changed")).toBeVisible();

  await page.getByTestId("nav-deviations").click();
  await expect(page.getByTestId("deviations-table")).toBeVisible();
  await page.getByTestId("tab-review-due-30d").click();
  await expect(page.getByTestId("deviations-table")).toContainText("PY-TEST-002");

  await page.getByTestId("nav-admin-import").click();
  await page
    .getByTestId("upload-file-input")
    .setInputFiles("e2e/fixtures/synthetic_index_v2.json");
  await page.getByTestId("upload-submit").click();
  await expect(page.getByTestId("import-result")).toBeVisible();
  await expect(page.getByTestId("version-row-0.0.1-synthetic")).toBeVisible();
});
