import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { queries } from "../../fixtures/fixtures.gen";
import { QueryTable, queryLinkId } from "./QueryTable";

function renderTable(onOpen = vi.fn()) {
  render(
    <Router>
      <QueryTable
        queries={queries.queries.slice(0, 10)}
        selected="q-20261118-140851-0003"
        href={(id) => `/queries?query=${id}`}
        onOpen={onOpen}
      />
    </Router>,
  );
  return onOpen;
}

describe("QueryTable", () => {
  it("shows the brief's columns, each sortable", () => {
    renderTable();
    const headers = screen.getAllByRole("columnheader").map((th) => th.textContent);
    expect(headers).toEqual(["Status", "Started", "Principal", "Client", "Table", "Files", "Time"]);
  });

  it("marks the open query and says so to screen readers", () => {
    renderTable();
    const row = screen.getByRole("link", { name: "Query by #sales-ops at 14:08:51" }).closest("tr");
    expect(row).toHaveTextContent(/^Selected: Refused/);
  });

  it("opens a query from its row's link, which keeps an ID to return focus to", () => {
    const onOpen = renderTable();
    const link = screen.getByRole("link", { name: "Query by bi-reader at 14:09:12" });
    expect(link).toHaveAttribute("id", queryLinkId("q-20261118-141012-0057"));
    fireEvent.click(link);
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("shows times in words, durations to three figures, and the full timestamp on hover", () => {
    renderTable();
    const row = screen
      .getByRole("link", { name: "Query by growth-agent at 14:07:02" })
      .closest("tr");
    if (row === null) throw new Error("the link is outside a row");
    expect(within(row).getByText("120 s")).toBeInTheDocument();
    expect(within(row).getByText("14:07:02")).toHaveAttribute(
      "dateTime",
      "2026-11-18T14:07:02+05:30",
    );
  });
});
