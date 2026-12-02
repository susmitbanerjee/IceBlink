import { type KeyboardEvent, type ReactNode, useId, useRef } from "react";
import styles from "./Tabs.module.css";
import { Tag } from "./Tag";

/** One tab: its label, an optional count, and the panel it shows. */
export interface TabItem {
  readonly id: string;
  readonly label: string;
  /** Already formatted, such as "7". */
  readonly count?: string;
  readonly panel: ReactNode;
}

interface TabsProps {
  /** What the tabs switch between, such as "Table views". */
  readonly label: string;
  readonly tabs: readonly TabItem[];
  readonly selected: string;
  readonly onSelect: (id: string) => void;
}

/** The step from a key press to the tab it moves to, or none for other keys. */
const STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

/**
 * Underline tabs: the active tab is ink with a 2px ink underline. One tab stop; the arrow keys,
 * Home and End move between tabs and show each as they go.
 */
export function Tabs({ label, tabs, selected, onSelect }: TabsProps) {
  const prefix = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const current = tabs.find((tab) => tab.id === selected) ?? tabs[0];

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEPS[event.key];
    const index = tabs.findIndex((tab) => tab.id === current?.id);
    const next = step === undefined ? undefined : tabs[step(index, tabs.length)];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    onSelect(next.id);
    buttons.current.get(next.id)?.focus();
  }

  return (
    <div className={styles.tabs}>
      <div role="tablist" aria-label={label} className={styles.list} onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const isSelected = tab.id === current?.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                if (element === null) {
                  buttons.current.delete(tab.id);
                } else {
                  buttons.current.set(tab.id, element);
                }
              }}
              type="button"
              role="tab"
              id={`${prefix}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${prefix}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={styles.tab}
              onClick={() => onSelect(tab.id)}
            >
              {tab.label}
              {tab.count === undefined ? null : (
                <>
                  {" "}
                  <Tag>{tab.count}</Tag>
                </>
              )}
            </button>
          );
        })}
      </div>
      {current === undefined ? null : (
        <div
          role="tabpanel"
          id={`${prefix}-panel-${current.id}`}
          aria-labelledby={`${prefix}-tab-${current.id}`}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the ARIA tabs pattern makes a panel a tab stop, so text-only panels can be reached.
          tabIndex={0}
          className={styles.panel}
        >
          {current.panel}
        </div>
      )}
    </div>
  );
}
