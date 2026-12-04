import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryFilterBar } from "./QueryFilterBar";
import { parseView } from "./queriesView";

afterEach(() => {
  vi.useRealTimers();
});

function renderBar(search = "", showPrincipal = true) {
  const onChange = vi.fn();
  render(
    <QueryFilterBar
      view={parseView(new URLSearchParams(search))}
      principals={["analyst", "bi-reader"]}
      tables={["sales.orders"]}
      showPrincipal={showPrincipal}
      onChange={onChange}
    />,
  );
  return onChange;
}

describe("QueryFilterBar", () => {
  it("is a search element with the board's filters and the brief's table and duration", () => {
    renderBar();
    // jsdom doesn't map <search> to its landmark role; the browser tests check the role.
    expect(screen.getByLabelText("Filter queries").tagName).toBe("SEARCH");
    const names = screen
      .getAllByRole("combobox")
      .map((select) => select.getAttribute("aria-label"));
    expect(names).toEqual(["Client", "Status", "Principal", "Table", "Duration"]);
  });

  it("leaves out the principal menu for someone who sees only their own queries", () => {
    renderBar("", false);
    expect(screen.queryByRole("combobox", { name: "Principal" })).not.toBeInTheDocument();
  });

  it("keeps a principal from the URL as a choice even when this range has none of its queries", () => {
    renderBar("principal=finance-bot");
    expect(screen.getByRole("combobox", { name: "Principal" })).toHaveValue("finance-bot");
  });

  it("sends a search once typing pauses, replacing the history entry", () => {
    vi.useFakeTimers();
    const onChange = renderBar();
    const field = screen.getByRole("searchbox", { name: "Filter by SQL, table or principal" });
    fireEvent.change(field, { target: { value: "reg" } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(field, { target: { value: "region" } });
    act(() => vi.advanceTimersByTime(300));
    expect(onChange.mock.calls).toEqual([[{ search: "region" }, { replace: true }]]);
  });

  it("offers a minimum time the URL holds even when it isn't one of the usual choices", () => {
    const onChange = renderBar("min=500");
    const duration = screen.getByRole("combobox", { name: "Duration" });
    expect(duration).toHaveValue("500");
    fireEvent.change(duration, { target: { value: "10000" } });
    expect(onChange).toHaveBeenCalledWith({ minMs: 10_000 });
  });
});
