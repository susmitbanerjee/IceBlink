import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Progress } from "./Progress";

describe("Progress", () => {
  it("is a named progress bar with its value", () => {
    render(<Progress label="Freshness of sales.orders" value={70} tone="ok" />);
    const bar = screen.getByRole("progressbar", { name: "Freshness of sales.orders" });
    expect(bar).toHaveAttribute("value", "70");
    expect(bar).toHaveAttribute("max", "100");
  });
});
