import { describe, expect, it } from "vitest";
import { keyAction, type TreeNode, visibleNodes } from "./treeModel";

const catalog: readonly TreeNode[] = [
  {
    id: "glue",
    label: "glue",
    children: [
      { id: "crm", label: "crm", children: [{ id: "crm.accounts", label: "accounts" }] },
      {
        id: "sales",
        label: "sales",
        children: [
          { id: "sales.orders", label: "orders" },
          { id: "sales.refunds", label: "refunds" },
        ],
      },
    ],
  },
  { id: "notebooks", label: "Notebooks" },
];

const open = new Set(["glue", "sales"]);
const rows = visibleNodes(catalog, open);

describe("visibleNodes", () => {
  it("lists roots and the children of expanded nodes, with their place in each set", () => {
    expect(rows.map((row) => [row.node.id, row.level, row.position, row.setSize])).toEqual([
      ["glue", 1, 1, 2],
      ["crm", 2, 1, 2],
      ["sales", 2, 2, 2],
      ["sales.orders", 3, 1, 2],
      ["sales.refunds", 3, 2, 2],
      ["notebooks", 1, 2, 2],
    ]);
  });
});

describe("keyAction", () => {
  it.each([
    ["ArrowDown", "crm", { kind: "focus", id: "sales" }],
    ["ArrowUp", "crm", { kind: "focus", id: "glue" }],
    ["ArrowUp", "glue", undefined],
    ["Home", "sales.refunds", { kind: "focus", id: "glue" }],
    ["End", "glue", { kind: "focus", id: "notebooks" }],
    ["ArrowRight", "crm", { kind: "expand", ids: ["crm"] }],
    ["ArrowRight", "sales", { kind: "focus", id: "sales.orders" }],
    ["ArrowRight", "sales.orders", undefined],
    ["ArrowLeft", "sales", { kind: "collapse", id: "sales" }],
    ["ArrowLeft", "sales.orders", { kind: "focus", id: "sales" }],
    ["ArrowLeft", "notebooks", undefined],
    ["Enter", "sales.orders", { kind: "select", id: "sales.orders" }],
    [" ", "crm", { kind: "select", id: "crm" }],
    ["*", "crm", { kind: "expand", ids: ["crm", "sales"] }],
    ["r", "sales.orders", { kind: "focus", id: "sales.refunds" }],
    ["N", "glue", { kind: "focus", id: "notebooks" }],
    ["g", "notebooks", { kind: "focus", id: "glue" }],
    ["x", "glue", undefined],
    ["Tab", "glue", undefined],
  ] as const)("%s on %s", (key, focusId, expected) => {
    expect(keyAction(key, rows, focusId, open)).toEqual(expected);
  });
});
