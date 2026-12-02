import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Search } from "./Search";

describe("Search", () => {
  it("is a search field named by its label, with its shortcut announced", () => {
    const onChange = vi.fn();
    render(
      <Search
        label="Search Studio"
        shortcut={{ keys: "⌘K", aria: "Meta+K" }}
        onChange={onChange}
      />,
    );
    const field = screen.getByRole("searchbox", { name: "Search Studio" });
    expect(field).toHaveAttribute("placeholder", "Search");
    expect(field).toHaveAttribute("aria-keyshortcuts", "Meta+K");
    fireEvent.change(field, { target: { value: "orders" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });
});
