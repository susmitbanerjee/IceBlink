import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartTooltip } from "./ChartTooltip";

describe("ChartTooltip", () => {
  it("shows details beside the point, hidden from screen readers that get them elsewhere", () => {
    render(
      <ChartTooltip x={40} y={10} width={400}>
        Snapshot 8841
      </ChartTooltip>,
    );
    const tooltip = screen.getByText("Snapshot 8841");
    expect(tooltip).toHaveAttribute("aria-hidden", "true");
    expect(tooltip).toHaveStyle({ insetInlineStart: "40px" });
  });
});
