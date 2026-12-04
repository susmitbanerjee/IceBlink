import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { salesOrdersSnapshots } from "../../fixtures/fixtures.gen";
import { manySnapshots, STORY_NOW } from "../../fixtures/viz";
import { SnapshotWaterline } from "./SnapshotWaterline";

function renderWaterline(range: "1h" | "24h" = "1h") {
  return render(
    <SnapshotWaterline
      snapshots={salesOrdersSnapshots.snapshots}
      pinnedId="8841"
      now={STORY_NOW}
      initialRange={range}
    />,
  );
}

describe("SnapshotWaterline", () => {
  it("says which snapshot queries read and how many arrived in the last hour", () => {
    renderWaterline();
    expect(
      screen.getByRole("figure", {
        name: "Reading snapshot 8841, committed 13:58:44. 12 snapshots in the last hour.",
      }),
    ).toBeInTheDocument();
  });

  it("draws one tick per snapshot in range, with the pinned one marked", () => {
    renderWaterline();
    const ticks = within(
      screen.getByRole("listbox", { name: "Snapshots in the last 1h" }),
    ).getAllByRole("option");
    expect(ticks).toHaveLength(12);
    expect(screen.getByText("8841 · 13:58:44")).toBeInTheDocument();
  });

  it("moves between ticks with the arrow keys, showing each one's details", () => {
    renderWaterline();
    const strip = screen.getByRole("listbox");
    fireEvent.focus(strip);
    const pinned = screen.getByRole("option", { name: /^Snapshot 8841, pinned/ });
    expect(strip).toHaveAttribute("aria-activedescendant", pinned.id);
    fireEvent.keyDown(strip, { key: "ArrowLeft" });
    const before = screen.getByRole("option", { name: /^Snapshot 8840/ });
    expect(strip).toHaveAttribute("aria-activedescendant", before.id);
    expect(before).toHaveAccessibleName(
      /Committed 13:53:44, append. \d+ files? added, [\d,]+ rows added/,
    );
    fireEvent.keyDown(strip, { key: "End" });
    expect(strip).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: /^Snapshot 8842/ }).id,
    );
  });

  it("changes range with the range buttons", () => {
    renderWaterline();
    fireEvent.click(screen.getByRole("radio", { name: "24h" }));
    expect(screen.getByRole("listbox", { name: "Snapshots in the last 24h" })).toBeInTheDocument();
  });

  it("shows the same snapshots as a table", () => {
    renderWaterline();
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table", { name: "Snapshots" });
    expect(within(table).getByText("8842")).toBeInTheDocument();
    expect(within(table).getByText("214380")).toBeInTheDocument();
  });

  it("still renders 10,000 snapshots, bucketed into a bounded number of ticks", () => {
    render(
      <SnapshotWaterline
        snapshots={manySnapshots(10_000)}
        pinnedId="100000"
        now={STORY_NOW}
        initialRange="30d"
      />,
    );
    const ticks = screen.getAllByRole("option");
    expect(ticks.length).toBeLessThanOrEqual(640 / 4 + 1);
    expect(
      ticks.some((tick) => /snapshots, \d+ to \d+/.test(tick.getAttribute("aria-label") ?? "")),
    ).toBe(true);
  });
});
