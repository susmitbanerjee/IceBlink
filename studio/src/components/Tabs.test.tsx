import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { type TabItem, Tabs } from "./Tabs";

const tabs: readonly TabItem[] = [
  { id: "overview", label: "Overview", panel: <p>Overview panel</p> },
  { id: "columns", label: "Columns", count: "7", panel: <p>Columns panel</p> },
  { id: "data", label: "Data", panel: <p>Data panel</p> },
  { id: "access", label: "Access", count: "5", panel: <p>Access panel</p> },
];

function TableViews() {
  const [selected, setSelected] = useState("overview");
  return <Tabs label="Table views" tabs={tabs} selected={selected} onSelect={setSelected} />;
}

describe("Tabs", () => {
  it("shows the selected tab's panel, labelled by the tab", () => {
    render(<TableViews />);
    expect(screen.getByRole("tablist", { name: "Table views" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Overview" })).toHaveTextContent("Overview panel");
  });

  it("is one tab stop, moved with the arrow keys, Home and End", () => {
    render(<TableViews />);
    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Columns 7" })).toHaveAttribute("tabindex", "-1");

    overview.focus();
    fireEvent.keyDown(overview, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Columns 7" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Columns panel");

    fireEvent.keyDown(document.activeElement ?? overview, { key: "End" });
    expect(screen.getByRole("tab", { name: "Access 5" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement ?? overview, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement ?? overview, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Access 5" })).toHaveFocus();
    fireEvent.keyDown(document.activeElement ?? overview, { key: "Home" });
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Overview panel");
  });

  it("selects a tab on click", () => {
    render(<TableViews />);
    fireEvent.click(screen.getByRole("tab", { name: "Data" }));
    expect(screen.getByRole("tabpanel", { name: "Data" })).toHaveTextContent("Data panel");
  });
});
