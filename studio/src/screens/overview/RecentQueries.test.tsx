import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { overviewDay } from "../../fixtures/fixtures.gen";
import { RecentQueries } from "./RecentQueries";

describe("RecentQueries", () => {
  it("lists each query as one link to its detail, newest first", () => {
    render(
      <Router>
        <RecentQueries queries={overviewDay.recentQueries} empty={null} />
      </Router>,
    );
    const links = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.includes("query="));
    expect(links).toHaveLength(10);
    expect(links[3]).toHaveAccessibleName(
      "14:08:51 Refused #sales-ops asked for finance.ledger · refused by policy",
    );
    expect(links[3]).toHaveAttribute("href", "/queries?query=q-20261118-140851-0003");
    expect(screen.getByRole("link", { name: "Open log" })).toHaveAttribute("href", "/queries");
  });

  it("shows what it is given when there are no queries", () => {
    render(
      <Router>
        <RecentQueries queries={[]} empty={<p>Nothing yet</p>} />
      </Router>,
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
});
