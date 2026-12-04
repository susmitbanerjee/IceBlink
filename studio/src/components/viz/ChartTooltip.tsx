import type { ReactNode } from "react";
import styles from "./ChartTooltip.module.css";

interface ChartTooltipProps {
  /** Pixels from the chart's left edge to the point it describes. */
  readonly x: number;
  /** Pixels from the chart's top edge to the point it describes. */
  readonly y: number;
  /** The chart's width, so the tooltip turns back before the right edge. */
  readonly width: number;
  readonly children: ReactNode;
}

/**
 * The details of the point under the pointer or the keyboard focus. Visual only: the same text
 * is the focused element's label and is in the table, so screen readers skip this copy.
 */
export function ChartTooltip({ x, y, width, children }: ChartTooltipProps) {
  const flip = x > width / 2;
  return (
    <div
      className={flip ? `${styles.tooltip} ${styles.flip}` : styles.tooltip}
      style={{ insetInlineStart: x, insetBlockStart: y }}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}
