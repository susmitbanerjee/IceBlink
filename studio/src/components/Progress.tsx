import { classNames } from "./classNames";
import styles from "./Progress.module.css";

interface ProgressProps {
  /** What is measured, such as "Snapshot lag for sales.orders". Screen readers hear it. */
  readonly label: string;
  readonly value: number;
  readonly max?: number;
  /** "ok" for health bars, such as freshness; the default is accent. */
  readonly tone?: "accent" | "ok";
}

/** A 4px bar with square ends, for a share or a level. The numbers beside it say the value. */
export function Progress({ label, value, max = 100, tone = "accent" }: ProgressProps) {
  return (
    <progress
      className={classNames(styles.progress, tone === "ok" && styles.ok)}
      aria-label={label}
      value={value}
      max={max}
    />
  );
}
