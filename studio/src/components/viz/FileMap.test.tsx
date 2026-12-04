import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { revenueQuery, salesOrdersFiles } from "../../fixtures/fixtures.gen";
import { FileMap } from "./FileMap";

const readIndexes = revenueQuery.receipt.tables[0]?.fileIndexes ?? [];

describe("FileMap", () => {
  it("says how many files the query read, as the picture's label", () => {
    render(<FileMap files={salesOrdersFiles} mode="read" readIndexes={readIndexes} cell="small" />);
    expect(screen.getByRole("img", { name: "57 of 1,204 files read (4.7%)" })).toBeInTheDocument();
    expect(
      screen.getByRole("figure", { name: "57 of 1,204 files read (4.7%)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("read · 57")).toBeInTheDocument();
    expect(screen.getByText(/skipped · 1,147/)).toBeInTheDocument();
  });

  it("draws read files in one path and the rest in another", () => {
    const { container } = render(
      <FileMap files={salesOrdersFiles} mode="read" readIndexes={readIndexes} />,
    );
    const paths = [...container.querySelectorAll("svg path")].map(
      (path) => (path.getAttribute("d") ?? "").split("M").length - 1,
    );
    expect(paths).toEqual([1147, 57]);
  });

  it("ramps files by size and outlines the small ones, with a legend", () => {
    const { container } = render(<FileMap files={salesOrdersFiles} mode="size" />);
    expect(screen.getByRole("img", { name: "1,204 files; 312 under 32 MB" })).toBeInTheDocument();
    expect(screen.getByText("under 32 MB · 312")).toBeInTheDocument();
    const outline = container.querySelectorAll("svg path")[5];
    expect((outline?.getAttribute("d") ?? "").split("M").length - 1).toBe(312);
  });

  it("gives keyboard and screen-reader users every file through the table", () => {
    render(<FileMap files={salesOrdersFiles} mode="read" readIndexes={readIndexes} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table", { name: "Data files" });
    expect(table).toHaveAttribute("aria-rowcount", "1205");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["File", "Partition", "Bytes", "Rows", "Read"]);
  });

  it("leaves out its caption and toggle when bare, inside a view that has its own", () => {
    render(
      <FileMap files={salesOrdersFiles} mode="read" readIndexes={readIndexes} cell="small" bare />,
    );
    expect(screen.getByRole("img", { name: "57 of 1,204 files read (4.7%)" })).toBeInTheDocument();
    expect(screen.queryByRole("figure")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show as table" })).not.toBeInTheDocument();
    expect(screen.getByText("read · 57")).toBeInTheDocument();
  });

  it("shows a file's details on hover", () => {
    const { container } = render(
      <FileMap files={salesOrdersFiles} mode="read" readIndexes={readIndexes} />,
    );
    const svg = container.querySelector("svg");
    if (svg === null) throw new Error("no svg");
    fireEvent.mouseMove(svg, { clientX: 3, clientY: 3 });
    expect(screen.getByText(/^File 1, skipped$/)).toBeInTheDocument();
    expect(screen.getByText("created_at_day=2026-10-20")).toBeInTheDocument();
  });
});
