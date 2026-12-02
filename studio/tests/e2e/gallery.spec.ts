import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** WCAG 2.2 AA, which Studio must meet (AGENTS.md, Studio rules). */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTIONS = ["Foundations", "Controls", "Status", "Layout", "Data", "Shell"] as const;

async function openGallery(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./dev/gallery");
  await expect(page.getByRole("heading", { level: 1, name: "Whiteout" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

test("the gallery shows every section, with no axe violations or console errors", async ({
  page,
}) => {
  const errors = await openGallery(page);
  for (const section of SECTIONS) {
    await expect(page.getByRole("heading", { level: 2, name: section, exact: true })).toBeVisible();
  }
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test("the gallery draws with the self-hosted fonts", async ({ page }) => {
  await openGallery(page);
  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((face) => face.status === "loaded")
      .map((face) => face.family.replaceAll('"', "")),
  );
  expect(new Set(loaded)).toEqual(new Set(["Geist", "Geist Mono"]));
});

for (const section of SECTIONS) {
  test(`${section} matches its approved snapshot`, async ({ page }) => {
    await openGallery(page);
    const region = page.locator(`[data-gallery-section="${section}"]`);
    await expect(region).toHaveScreenshot(`${section.toLowerCase()}.png`);
  });
}

test("Segmented moves its choice with the arrow keys", async ({ page }) => {
  await openGallery(page);
  const range = page.getByRole("group", { name: "Range", exact: true });
  await range.getByRole("radio", { name: "1 h" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(range.getByRole("radio", { name: "24 h" })).toBeChecked();
  await expect(range.getByRole("radio", { name: "24 h" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(range.getByRole("radio", { name: "15 min" })).toBeChecked();
});

test("Tabs and Tree work from the keyboard in a real browser", async ({ page }) => {
  await openGallery(page);
  await page.getByRole("tab", { name: "Overview" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Columns 7" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toHaveText("Seven columns.");

  const tree = page.getByRole("tree", { name: "Catalog" });
  await tree.getByRole("treeitem", { name: /^orders/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(tree.getByRole("treeitem", { name: /^refunds/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tree.getByRole("treeitem", { name: /^refunds/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("DataTable sorts from the keyboard and renders only the rows in view", async ({ page }) => {
  await openGallery(page);
  const table = page.getByRole("table", { name: "Newest orders" });
  await expect(table).toHaveAttribute("aria-rowcount", "10001");
  expect(await table.locator("tbody tr[aria-rowindex]").count()).toBeLessThan(40);
  const amount = table.getByRole("columnheader", { name: /amount/ });
  await amount.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(amount).toHaveAttribute("aria-sort", "ascending");
  await page.keyboard.press("Space");
  await expect(amount).toHaveAttribute("aria-sort", "descending");
});

test("the tooltip describes its trigger", async ({ page }) => {
  await openGallery(page);
  const trigger = page.getByRole("button", { name: "Refresh catalog" });
  await expect(trigger).toHaveAccessibleDescription("Reload the catalog from AWS Glue");
});
