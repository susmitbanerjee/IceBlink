import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { overviewDay } from "../../fixtures/fixtures.gen";
import { FreshTables } from "./FreshTables";

const inRouter = (ui: ReactNode) => render(<Router>{ui}</Router>);

describe("FreshTables", () => {
  it("gives each table a row, with headers for screen readers", () => {
    inRouter(<FreshTables tables={overviewDay.freshTables} />);
    const table = screen.getByRole("table", { name: "Fresh tables" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Table", "Snapshot", "Committed", "Lag"]);
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    expect(screen.getByRole("link", { name: "View all" })).toHaveAttribute("href", "/catalog");
  });

  it("shows the commit time, with the whole timestamp on hover", () => {
    inRouter(<FreshTables tables={overviewDay.freshTables} />);
    const time = screen.getByText("13:58:44");
    expect(time).toHaveAttribute("dateTime", "2026-11-18T13:58:44+05:30");
    expect(time.getAttribute("title")).toContain("2026");
  });

  it("says when there are no tables yet", () => {
    inRouter(<FreshTables tables={[]} />);
    expect(screen.getByText(/No tables yet/)).toBeInTheDocument();
  });
});
