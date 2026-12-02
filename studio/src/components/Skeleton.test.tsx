import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("tells screen readers what is loading and draws only decoration", () => {
    const { container } = render(<Skeleton label="Loading tables" lines={4} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading tables");
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(4);
  });

  it("draws one block for a chart or card body", () => {
    const { container } = render(<Skeleton label="Loading the chart" shape="block" />);
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(1);
  });
});
