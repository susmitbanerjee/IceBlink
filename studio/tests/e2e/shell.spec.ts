import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { versionFixture } from "../../src/fixtures/version";

/** Each destination, its link text, and its path under /studio/. */
const destinations = [
  { name: "Overview", path: "" },
  { name: "SQL", path: "sql" },
  { name: "Catalog", path: "catalog" },
  { name: "Queries", path: "queries" },
  { name: "Access", path: "access" },
  { name: "Connect", path: "connect" },
] as const;

/** WCAG 2.2 AA, which Studio must meet (AGENTS.md, Studio rules). */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Serves the version fixture, and collects console errors such as CSP violations. */
async function openStudio(page: Page, path: string): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  await page.route("**/studio/api/v1/version", (route) => route.fulfill({ json: versionFixture }));
  await page.goto(path);
  return errors;
}

/** Presses Tab until `target` has focus, as a keyboard user would. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 20; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) {
      return;
    }
  }
  throw new Error("Twenty presses of Tab never reached the link.");
}

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

test("the shell loads with the mark, every destination and the version", async ({ page }) => {
  const errors = await openStudio(page, "./");
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: "iceblink Studio" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Studio" });
  for (const destination of destinations) {
    await expect(nav.getByRole("link", { name: destination.name, exact: true })).toBeVisible();
  }
  await expect(page.getByText(`iceblink ${versionFixture.version}`)).toBeVisible();
  await expectNoAxeViolations(page);
  expect(errors).toEqual([]);
});

for (const destination of destinations) {
  test(`${destination.name} is reachable by keyboard and passes axe`, async ({ page }) => {
    const errors = await openStudio(page, "./not-a-page");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Studio" });
    const link = nav.getByRole("link", { name: destination.name, exact: true });
    await tabTo(page, link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/studio/${destination.path}$`));
    await expect(page.getByRole("heading", { level: 1, name: destination.name })).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expectNoAxeViolations(page);
    expect(errors).toEqual([]);
  });
}

test("a path that is no destination says so and passes axe", async ({ page }) => {
  const errors = await openStudio(page, "./not-a-page");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expectNoAxeViolations(page);
  expect(errors).toEqual([]);
});
