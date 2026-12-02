import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import styles from "./Tree.module.css";
import { hasChildren, keyAction, type TreeAction, type TreeNode, visibleNodes } from "./treeModel";

interface TreeProps {
  /** What the tree holds, such as "Catalog". */
  readonly label: string;
  readonly nodes: readonly TreeNode[];
  readonly selectedId?: string;
  readonly onSelect?: (id: string) => void;
  /** Nodes open at first. */
  readonly defaultExpanded?: readonly string[];
}

/** What each row needs from the tree as a whole. */
interface Context {
  readonly expanded: ReadonlySet<string>;
  readonly selectedId: string | undefined;
  readonly tabStop: string | undefined;
  readonly items: Map<string, HTMLLIElement>;
  readonly onClick: (node: TreeNode) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLLIElement>) => void;
}

/**
 * A tree of catalogs, namespaces and tables (the ARIA tree pattern). One tab stop; arrows move
 * and open, Home and End jump, Enter or Space selects, * opens siblings, letters type ahead.
 */
export function Tree({ label, nodes, selectedId, onSelect, defaultExpanded = [] }: TreeProps) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const [focusId, setFocusId] = useState<string>();
  const rows = useMemo(() => visibleNodes(nodes, expanded), [nodes, expanded]);
  const items = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef(false);
  const tabStop = rows.some((row) => row.node.id === focusId)
    ? focusId
    : (rows.find((row) => row.node.id === selectedId) ?? rows[0])?.node.id;

  useEffect(() => {
    if (moved.current && tabStop !== undefined) {
      moved.current = false;
      items.current.get(tabStop)?.focus();
    }
  }, [tabStop]);

  function apply(action: TreeAction) {
    switch (action.kind) {
      case "focus":
        moved.current = true;
        setFocusId(action.id);
        return;
      case "expand":
        setExpanded((open) => new Set([...open, ...action.ids]));
        return;
      case "collapse":
        setExpanded((open) => new Set([...open].filter((id) => id !== action.id)));
        return;
      case "select":
        onSelect?.(action.id);
    }
  }

  const context: Context = {
    expanded,
    selectedId,
    tabStop,
    items: items.current,
    onClick: (node) => {
      setFocusId(node.id);
      if (hasChildren(node)) {
        apply(
          expanded.has(node.id)
            ? { kind: "collapse", id: node.id }
            : { kind: "expand", ids: [node.id] },
        );
      }
      onSelect?.(node.id);
    },
    onKeyDown: (event) => {
      event.stopPropagation();
      const action =
        tabStop === undefined ? undefined : keyAction(event.key, rows, tabStop, expanded);
      if (action !== undefined) {
        event.preventDefault();
        apply(action);
      }
    },
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: ul role="tree" is the ARIA tree pattern's own markup.
    <ul role="tree" aria-label={label} className={styles.tree}>
      {renderLevel(nodes, 1, context)}
    </ul>
  );
}

function renderLevel(nodes: readonly TreeNode[], level: number, context: Context): ReactNode {
  return nodes.map((node, index) => {
    const parent = hasChildren(node);
    const open = parent && context.expanded.has(node.id);
    return (
      <li
        key={node.id}
        ref={(element) => {
          if (element === null) context.items.delete(node.id);
          else context.items.set(node.id, element);
        }}
        role="treeitem"
        aria-level={level}
        aria-setsize={nodes.length}
        aria-posinset={index + 1}
        aria-expanded={parent ? open : undefined}
        aria-selected={node.id === context.selectedId}
        tabIndex={node.id === context.tabStop ? 0 : -1}
        className={styles.item}
        onClick={(event) => {
          event.stopPropagation();
          context.onClick(node);
        }}
        onKeyDown={context.onKeyDown}
      >
        <span className={styles.row} data-level={Math.min(level, 6)}>
          {parent ? (
            <span className={styles.chevron}>
              <Icon name={open ? "chevron-down" : "chevron-right"} size="small" />
            </span>
          ) : (
            <span className={styles.spacer} />
          )}
          {node.icon === undefined ? null : <Icon name={node.icon} size="small" />}
          <span className={styles.label} title={node.label}>
            {node.label}
          </span>
          {node.meta === undefined ? null : <span className={styles.meta}>{node.meta}</span>}
        </span>
        {open ? (
          // biome-ignore lint/a11y/useSemanticElements: ul role="group" is the ARIA tree pattern's own markup.
          <ul role="group" className={styles.group}>
            {renderLevel(node.children ?? [], level + 1, context)}
          </ul>
        ) : null}
      </li>
    );
  });
}
