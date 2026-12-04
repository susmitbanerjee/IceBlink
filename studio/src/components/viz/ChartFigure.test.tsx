import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartFigure } from "./ChartFigure";

describe("ChartFigure", () => {
  it("captions the picture with its summary and swaps in the table on request", () => {
    render(
      <ChartFigure summary="57 of 1,204 files read (4.7%)" table={<table aria-label="Files" />}>
        <svg role="img" aria-label="57 of 1,204 files read (4.7%)" />
      </ChartFigure>,
    );
    expect(
      screen.getByRole("figure", { name: "57 of 1,204 files read (4.7%)" }),
    ).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Show as table" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("table", { name: "Files" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByRole("img")).toBeInTheDocument();
  });
});
