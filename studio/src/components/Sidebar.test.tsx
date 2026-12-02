import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { destinationGroups } from "../app/destinations";
import { Sidebar } from "./Sidebar";

function renderSidebar(activePath: string) {
  const { hook } = memoryLocation({ path: activePath, static: true });
  return render(
    <Router hook={hook}>
      <Sidebar
        groups={destinationGroups}
        activePath={activePath}
        counts={{ "/catalog": "42" }}
        footer={<p>iceblink 0.1.0</p>}
      />
    </Router>,
  );
}

describe("Sidebar", () => {
  it("links to the six destinations in order", () => {
    renderSidebar("/");
    const nav = screen.getByRole("navigation", { name: "Studio" });
    const names = within(nav)
      .getAllByRole("link")
      .map((link) => link.querySelector("span")?.textContent);
    expect(names).toEqual(["Overview", "SQL", "Catalog", "Queries", "Access", "Connect"]);
  });

  it("groups Access and Connect under Govern", () => {
    renderSidebar("/");
    expect(screen.getByRole("heading", { level: 2, name: "Govern" })).toBeInTheDocument();
  });

  it("marks only the current destination as the current page", () => {
    renderSidebar("/sql");
    const nav = screen.getByRole("navigation", { name: "Studio" });
    expect(within(nav).getByRole("link", { name: "SQL" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("names Iceblink Studio in the home link, beside the mark", () => {
    renderSidebar("/");
    expect(screen.getByRole("link", { name: "iceblink Studio" })).toHaveAttribute("href", "/");
  });

  it("shows counts beside destinations and the footer", () => {
    renderSidebar("/");
    expect(screen.getByRole("link", { name: "Catalog 42" })).toBeInTheDocument();
    expect(screen.getByText("iceblink 0.1.0")).toBeInTheDocument();
  });
});
