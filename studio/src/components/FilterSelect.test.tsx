import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilterSelect } from "./FilterSelect";

const options = [
  { value: "psql", label: "psql" },
  { value: "bi", label: "BI tool" },
] as const;

function renderFilter(value: "psql" | "bi" | null, onChange = vi.fn()) {
  render(
    <FilterSelect
      label="Client"
      allLabel="All clients"
      options={options}
      value={value}
      onChange={onChange}
    />,
  );
  return onChange;
}

describe("FilterSelect", () => {
  it("shows its name until a choice is made", () => {
    renderFilter(null);
    expect(screen.getByRole("combobox", { name: "Client" })).toHaveValue("");
    expect(screen.getByText("Client")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("option", { name: "All clients" })).toBeInTheDocument();
  });

  it("shows the choice it holds", () => {
    renderFilter("bi");
    expect(screen.getByRole("combobox", { name: "Client" })).toHaveValue("bi");
    expect(screen.getAllByText("BI tool")).toHaveLength(2);
  });

  it("reports a choice, and null for the one that clears it", () => {
    const onChange = renderFilter("bi");
    const select = screen.getByRole("combobox", { name: "Client" });
    fireEvent.change(select, { target: { value: "psql" } });
    fireEvent.change(select, { target: { value: "" } });
    expect(onChange.mock.calls).toEqual([["psql"], [null]]);
  });
});
