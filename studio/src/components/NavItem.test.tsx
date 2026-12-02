import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { NavItem } from "./NavItem";

function renderItem(active: boolean) {
  const { hook } = memoryLocation({ path: "/", static: true });
  return render(
    <Router hook={hook}>
      <NavItem href="/catalog" label="Catalog" icon="catalog" count="42" active={active} />
    </Router>,
  );
}

describe("NavItem", () => {
  it("links to its destination and shows its count", () => {
    renderItem(false);
    const link = screen.getByRole("link", { name: "Catalog 42" });
    expect(link).toHaveAttribute("href", "/catalog");
    expect(link).not.toHaveAttribute("aria-current");
  });

  it("marks the current page", () => {
    renderItem(true);
    expect(screen.getByRole("link", { name: "Catalog 42" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
