import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { overviewHour } from "../../fixtures/fixtures.gen";
import { Sparkline, type SparkPoint, sparklineSummary } from "./Sparkline";

const points: SparkPoint[] = overviewHour.activityByClient.map((bucket) => ({
  time: bucket.start,
  value: bucket.p95Ms,
}));

describe("Sparkline", () => {
  it("sums up the line's range and latest value", () => {
    expect(
      sparklineSummary("p95 latency", [
        { time: "2026-11-18T14:00:00+05:30", value: 1100 },
        { time: "2026-11-18T14:05:00+05:30", value: null },
        { time: "2026-11-18T14:10:00+05:30", value: 2400 },
      ]),
    ).toMatch(/^p95 latency: from 1\D10 s to 2\D40 s, now 2\D40 s\.$/);
    expect(sparklineSummary("p95 latency", [])).toBe("p95 latency: no queries in this window.");
  });

  it("draws the line and its area, labelled with the summary", () => {
    const { container } = render(<Sparkline label="p95 latency" points={points} bare />);
    expect(
      screen.getByRole("img", { name: sparklineSummary("p95 latency", points) }),
    ).toBeInTheDocument();
    expect(container.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(
      12,
    );
    expect(container.querySelector("polygon")).toBeInTheDocument();
  });

  it("shows the same values as a table when it stands alone", () => {
    render(<Sparkline label="p95 latency" points={points} tone="violet" />);
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    expect(
      within(screen.getByRole("table", { name: "p95 latency" })).getAllByRole("row"),
    ).toHaveLength(13);
  });
});
