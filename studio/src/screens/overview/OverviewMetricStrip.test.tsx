import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { overviewDay } from "../../fixtures/fixtures.gen";
import { OverviewMetricStrip } from "./OverviewMetricStrip";

function renderStrip(metrics = overviewDay.metrics) {
  render(<OverviewMetricStrip metrics={metrics} activity={overviewDay.activityByClient} />);
  return screen.getByLabelText("Last 24 hours");
}

describe("OverviewMetricStrip", () => {
  it("draws queries an hour and p95 latency as labelled sparklines", () => {
    renderStrip();
    expect(screen.getByRole("img", { name: /^Queries an hour/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /^p95 latency/ })).toBeInTheDocument();
  });

  it("says when nothing has looked up metadata yet, and shows a fall in queries", () => {
    const strip = renderStrip({
      ...overviewDay.metrics,
      metadataCacheHitPercent: null,
      queriesChangePercent: -3.5,
    });
    expect(strip).toHaveTextContent("None yet");
    expect(strip).toHaveTextContent("-3.5%");
  });
});
