import type { IconName } from "./Icon";

/** One node in a Tree: a catalog, namespace, table or column, say. */
export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  /** Mono text at the end of the row, such as a count or a column type. */
  readonly meta?: string;
  readonly children?: readonly TreeNode[];
}

/** A node as drawn: where it sits among the rows a person can see. */
export interface VisibleNode {
  readonly node: TreeNode;
  readonly level: number;
  readonly parentId: string | undefined;
  readonly position: number;
  readonly setSize: number;
}

/** What a key press does to the tree. */
export type TreeAction =
  | { readonly kind: "focus"; readonly id: string }
  | { readonly kind: "expand"; readonly ids: readonly string[] }
  | { readonly kind: "collapse"; readonly id: string }
  | { readonly kind: "select"; readonly id: string };

export function hasChildren(node: TreeNode): boolean {
  return node.children !== undefined && node.children.length > 0;
}

/** The rows a person can see, top to bottom: every root, and children of expanded nodes. */
export function visibleNodes(
  nodes: readonly TreeNode[],
  expanded: ReadonlySet<string>,
  level = 1,
  parentId: string | undefined = undefined,
): VisibleNode[] {
  return nodes.flatMap((node, index) => {
    const row: VisibleNode = { node, level, parentId, position: index + 1, setSize: nodes.length };
    const open = hasChildren(node) && expanded.has(node.id);
    return open ? [row, ...visibleNodes(node.children ?? [], expanded, level + 1, node.id)] : [row];
  });
}

/** The ARIA tree pattern's keys, for the focused row. Undefined: the key does nothing here. */
export function keyAction(
  key: string,
  rows: readonly VisibleNode[],
  focusId: string,
  expanded: ReadonlySet<string>,
): TreeAction | undefined {
  const index = rows.findIndex((row) => row.node.id === focusId);
  const row = rows[index];
  if (row === undefined) return undefined;
  const focus = (target: VisibleNode | undefined): TreeAction | undefined =>
    target === undefined ? undefined : { kind: "focus", id: target.node.id };
  const open = expanded.has(row.node.id);
  switch (key) {
    case "ArrowDown":
      return focus(rows[index + 1]);
    case "ArrowUp":
      return focus(rows[index - 1]);
    case "Home":
      return focus(rows[0]);
    case "End":
      return focus(rows[rows.length - 1]);
    case "ArrowRight":
      if (!hasChildren(row.node)) return undefined;
      return open ? focus(rows[index + 1]) : { kind: "expand", ids: [row.node.id] };
    case "ArrowLeft":
      if (hasChildren(row.node) && open) return { kind: "collapse", id: row.node.id };
      return focus(rows.find((candidate) => candidate.node.id === row.parentId));
    case "Enter":
    case " ":
      return { kind: "select", id: row.node.id };
    case "*":
      return { kind: "expand", ids: siblingParents(rows, row) };
    default:
      return typeAhead(key, rows, index);
  }
}

/** The row's siblings, itself included, that have children. */
function siblingParents(rows: readonly VisibleNode[], row: VisibleNode): string[] {
  return rows
    .filter((candidate) => candidate.parentId === row.parentId && candidate.level === row.level)
    .filter((candidate) => hasChildren(candidate.node))
    .map((candidate) => candidate.node.id);
}

/** A printable key moves to the next row whose label starts with it, wrapping round. */
function typeAhead(
  key: string,
  rows: readonly VisibleNode[],
  from: number,
): TreeAction | undefined {
  if (key.length !== 1 || key.trim() === "") return undefined;
  const letter = key.toLocaleLowerCase();
  for (let step = 1; step <= rows.length; step += 1) {
    const candidate = rows[(from + step) % rows.length];
    if (candidate?.node.label.toLocaleLowerCase().startsWith(letter)) {
      return { kind: "focus", id: candidate.node.id };
    }
  }
  return undefined;
}
