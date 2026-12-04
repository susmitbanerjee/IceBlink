import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { serveFixtures } from "./serveFixtures";

/** WCAG 2.2 AA, which Studio must meet (AGENTS.md, Studio rules). */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** The boards' moment: the fixtures' newest query started at 14:09:44 IST. */
const BOARD_TIME = new Date("2026-11-18T14:10:12+05:30");
const REVENUE = "q-20261118-141012-0057";

/** Opens Studio on the fixtures at the boards' moment, and collects console errors. */
async function openStudio(page: Page, path: string): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await serveFixtures(page);
  await page.clock.setFixedTime(BOARD_TIME);
  await page.goto(path);
  return errors;
}

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

/** Presses Tab until `target` has focus, as a keyboard user would. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Sixty presses of Tab never reached the target.");
}

const rows = (page: Page) =>
  page.getByRole("table", { name: "Queries, newest first" }).locator("tbody tr:not([role])");

test("the Overview shows the instance, its numbers, fresh tables and recent queries", async ({
  page,
}) => {
  const errors = await openStudio(page, "./");
  await expect(page.getByText(/acme-prod on ib-01 · read-only/)).toBeVisible();
  await expect(page.getByLabel("Last 24 hours", { exact: true })).toContainText("97.8%");
  await expect(page.getByRole("table", { name: "Fresh tables" })).toContainText("Current 7 s");
  await page.getByRole("link", { name: /^14:09:12 Done bi-reader read 57 files/ }).click();
  await expect(page).toHaveURL(new RegExp(`/studio/queries\\?query=${REVENUE}$`));
  await expect(page.getByRole("heading", { level: 2, name: "Query at 14:09:12" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("Queries keeps its filters in the URL across a reload, and Back undoes them", async ({
  page,
}) => {
  await openStudio(page, "queries");
  await expect(page.getByRole("search", { name: "Filter queries" })).toBeVisible();
  await page.getByRole("combobox", { name: "Client" }).selectOption("bi");
  await page.getByRole("radio", { name: "24 hours" }).click();
  await expect(page).toHaveURL(/\/studio\/queries\?range=24h&client=bi$/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Client" })).toHaveValue("bi");
  await expect(page.getByRole("radio", { name: "24 hours" })).toBeChecked();
  for (const row of await rows(page).all()) {
    await expect(row).toContainText("BI tool");
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/studio\/queries\?client=bi$/);
  await expect(page.getByRole("radio", { name: "1 hour" })).toBeChecked();
});

test("a query's detail opens and closes with the keyboard", async ({ page }) => {
  const errors = await openStudio(page, "queries");
  const link = page.getByRole("link", { name: "Query by bi-reader at 14:09:12" });
  await tabTo(page, link);
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { level: 2, name: "Query at 14:09:12" });
  await expect(heading).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`query=${REVENUE}$`));
  await expect(page.getByRole("img", { name: /57 of 1,204 files read/ })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(page).toHaveURL(/\/studio\/queries$/);
  expect(errors).toEqual([]);
});

test("both screens pass axe", async ({ page }) => {
  await openStudio(page, "./");
  await expect(page.getByRole("table", { name: "Fresh tables" })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.goto("queries?status=refused");
  await expect(rows(page).first()).toContainText("Refused");
  await expectNoAxeViolations(page);
});

/** The boards' width, a tablet, and a phone. Pictures are approved by a person. */
for (const width of [1440, 768, 360]) {
  test(`the Overview at ${width}px matches its approved picture`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openStudio(page, "./");
    await expect(page.getByRole("link", { name: /^13:58:10 Done/ })).toBeVisible();
    await expect(page).toHaveScreenshot(`overview-${width}.png`, { fullPage: true });
  });

  test(`Queries with a query open at ${width}px matches its approved picture`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openStudio(page, `queries?query=${REVENUE}`);
    await expect(page.getByRole("img", { name: /57 of 1,204 files read/ })).toBeVisible();
    await expect(page).toHaveScreenshot(`queries-${width}.png`, { fullPage: true });
  });
}
