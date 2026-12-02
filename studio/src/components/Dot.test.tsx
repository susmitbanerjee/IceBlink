import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Dot } from "./Dot";

describe("Dot", () => {
  it("shows the state in words beside a decorative square", () => {
    const { container } = render(<Dot tone="ok">Healthy</Dot>);
    expect(screen.getByText("Healthy")).toBeInTheDocument();
    expect(container.querySelector("[aria-hidden='true']")).toBeInTheDocument();
  });
});
