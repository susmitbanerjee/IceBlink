import { expect, type Page, test } from "@playwright/test";

/** Every visualisation specimen in the gallery, by its data-viz hook. */
const VISUALISATIONS = [
  "waterline",
  "waterline-dense",
  "file-map-read",
  "file-map-size",
  "receipt-compact",
  "receipt-full",
  "histogram-full",
  "histogram-inline",
  "activity",
  "sparkline",
] as const;
const WIDTHS = [360, 768, 1280] as const;

async function openGallery(page: Page, width = 1280): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("./dev/gallery");
  await page.locator('[data-viz="sparkline"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

for (const width of WIDTHS) {
  test(`visualisations match their approved snapshots at ${width}px`, async ({ page }) => {
    await openGallery(page, width);
    for (const name of VISUALISATIONS) {
      await expect(page.locator(`[data-viz="${name}"]`)).toHaveScreenshot(`${name}-${width}.png`);
    }
  });
}

test("FileMap draws 5,000 cells in under 50 ms (median of 5)", async ({ page }) => {
  await openGallery(page);
  const bench = page.locator('[data-viz="file-map-bench"]');
  const output = bench.locator("output");
  for (let run = 1; run <= 5; run += 1) {
    await bench.getByRole("button", { name: "Measure 5,000 cells" }).click();
    await expect(output).toHaveText(new RegExp(`\\(run ${run}\\)$`));
  }
  const times = ((await output.getAttribute("data-file-map-times")) ?? "").split(",").map(Number);
  const median = [...times].sort((a, b) => a - b)[2] ?? Number.POSITIVE_INFINITY;
  test.info().annotations.push({
    type: "FileMap 5,000 cells",
    description: `${times.join(", ")} ms; median ${median} ms`,
  });
  console.log(`FileMap 5,000 cells: ${times.join(", ")} ms; median ${median} ms`);
  expect(times).toHaveLength(5);
  expect(median).toBeLessThan(50);
});

test("the waterline's ticks work from the keyboard", async ({ page }) => {
  await openGallery(page);
  const waterline = page.locator('[data-viz="waterline"]');
  await waterline.getByRole("radio", { name: "24h" }).focus();
  await page.keyboard.press("ArrowLeft");
  const strip = waterline.getByRole("listbox", { name: "Snapshots in the last 1h" });
  await expect(strip).toBeVisible();
  await strip.focus();
  const pinned = waterline.getByRole("option", { name: /^Snapshot 8841, pinned/ });
  await expect(strip).toHaveAttribute(
    "aria-activedescendant",
    (await pinned.getAttribute("id")) ?? "",
  );
  await page.keyboard.press("ArrowLeft");
  const before = waterline.getByRole("option", { name: /^Snapshot 8840/ });
  await expect(strip).toHaveAttribute(
    "aria-activedescendant",
    (await before.getAttribute("id")) ?? "",
  );
  await expect(waterline.getByText("Committed 13:53:44, append")).toBeVisible();
  await page.keyboard.press("End");
  const newest = waterline.getByRole("option", { name: /^Snapshot 8842/ });
  await expect(strip).toHaveAttribute(
    "aria-activedescendant",
    (await newest.getAttribute("id")) ?? "",
  );
});

test("legend filters and table toggles work from the keyboard", async ({ page }) => {
  await openGallery(page);
  const activity = page.locator('[data-viz="activity"]');
  const slack = activity.getByRole("button", { name: "Slack" });
  await slack.focus();
  await page.keyboard.press("Enter");
  await expect(slack).toHaveAttribute("aria-pressed", "false");
  await expect(activity.getByRole("img")).not.toHaveAttribute("aria-label", /Slack/);
  const toggle = activity.getByRole("button", { name: "Show as table" });
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(activity.getByRole("table", { name: "Queries by client" })).toBeVisible();
});
