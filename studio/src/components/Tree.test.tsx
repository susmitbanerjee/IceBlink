import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Tree } from "./Tree";
import type { TreeNode } from "./treeModel";

const catalog: readonly TreeNode[] = [
  {
    id: "glue",
    label: "glue",
    icon: "catalog",
    meta: "ap-south-1",
    children: [
      {
        id: "crm",
        label: "crm",
        icon: "folder",
        meta: "6",
        children: [{ id: "crm.accounts", label: "accounts" }],
      },
      {
        id: "sales",
        label: "sales",
        icon: "folder",
        meta: "3",
        children: [
          { id: "sales.orders", label: "orders", icon: "table", meta: "8841" },
          { id: "sales.refunds", label: "refunds", icon: "table" },
        ],
      },
    ],
  },
];

function CatalogTree() {
  const [selected, setSelected] = useState<string>("sales.orders");
  return (
    <>
      <Tree
        label="Catalog"
        nodes={catalog}
        selectedId={selected}
        onSelect={setSelected}
        defaultExpanded={["glue", "sales"]}
      />
      <p>Selected {selected}</p>
    </>
  );
}

const item = (name: RegExp) => screen.getByRole("treeitem", { name });

describe("Tree", () => {
  it("is a named tree whose items know their level, place and state", () => {
    render(<CatalogTree />);
    expect(screen.getByRole("tree", { name: "Catalog" })).toBeInTheDocument();
    const orders = item(/^orders/);
    expect(orders).toHaveAttribute("aria-level", "3");
    expect(orders).toHaveAttribute("aria-posinset", "1");
    expect(orders).toHaveAttribute("aria-setsize", "2");
    expect(orders).toHaveAttribute("aria-selected", "true");
    expect(item(/^crm/)).toHaveAttribute("aria-expanded", "false");
    expect(item(/^sales/)).toHaveAttribute("aria-expanded", "true");
  });

  it("is one tab stop, on the selected node", () => {
    render(<CatalogTree />);
    const stops = screen.getAllByRole("treeitem").filter((node) => node.tabIndex === 0);
    expect(stops).toEqual([item(/^orders/)]);
  });

  it("works without a mouse: move, open, close, select", () => {
    render(<CatalogTree />);
    const orders = item(/^orders/);
    orders.focus();
    fireEvent.keyDown(orders, { key: "ArrowUp" });
    expect(item(/^sales/)).toHaveFocus();
    fireEvent.keyDown(item(/^sales/), { key: "ArrowLeft" });
    expect(item(/^sales/)).toHaveAttribute("aria-expanded", "false");
    fireEvent.keyDown(item(/^sales/), { key: "ArrowUp" });
    expect(item(/^crm/)).toHaveFocus();
    fireEvent.keyDown(item(/^crm/), { key: "ArrowRight" });
    expect(item(/^crm/)).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(item(/^crm/), { key: "ArrowRight" });
    expect(item(/^accounts/)).toHaveFocus();
    fireEvent.keyDown(item(/^accounts/), { key: "Enter" });
    expect(screen.getByText("Selected crm.accounts")).toBeInTheDocument();
    fireEvent.keyDown(item(/^accounts/), { key: "Home" });
    expect(item(/^glue/)).toHaveFocus();
    fireEvent.keyDown(item(/^glue/), { key: "s" });
    expect(item(/^sales/)).toHaveFocus();
  });

  it("opens a parent and selects a node on click", () => {
    render(<CatalogTree />);
    fireEvent.click(item(/^crm/));
    expect(item(/^crm/)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Selected crm")).toBeInTheDocument();
  });
});
