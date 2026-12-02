import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Mark } from "./Mark";

describe("Mark", () => {
  it("draws the crescent, slab and reflection from the brand geometry", () => {
    const { container } = render(<Mark />);
    expect(container.querySelector("path")).toHaveAttribute(
      "d",
      "M2.5 11.6 Q12 2.2 21.5 11.6 Q12 6.9 2.5 11.6 Z",
    );
    const [slab, reflection] = container.querySelectorAll("rect");
    expect(slab).toHaveAttribute("width", "17");
    expect(slab).toHaveAttribute("height", "4.2");
    expect(reflection).toHaveAttribute("width", "10");
    expect(reflection).toHaveAttribute("height", "2.4");
  });

  it("is hidden from assistive technology, since the wordmark names it", () => {
    render(<Mark tone="dark" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
