import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Metric } from "./Metric";

describe("Metric", () => {
  it("shows the label, value and chart, with the chart as its own definition", () => {
    render(
      <dl>
        <Metric
          label="Freshness lag"
          value="7 s"
          tone="ok"
          chart={<svg role="img" aria-label="Lag over the last hour" />}
        />
      </dl>,
    );
    expect(screen.getByRole("term")).toHaveTextContent("Freshness lag");
    expect(screen.getByText("7 s")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lag over the last hour" })).toBeInTheDocument();
  });

  it("keeps a very long value whole rather than cutting it", () => {
    render(
      <dl>
        <Metric label="Rows" value="18,446,744,073,709,551,615" />
      </dl>,
    );
    expect(screen.getByText("18,446,744,073,709,551,615")).toBeInTheDocument();
  });
});
