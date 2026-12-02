import type { ReactNode } from "react";
import { classNames } from "./classNames";
import styles from "./Metric.module.css";

interface MetricProps {
  /** Mono capital label, such as "Queries today". */
  readonly label: string;
  /** The value, already formatted with Intl, such as "8,634" or "1.9 s". */
  readonly value: string;
  /** Beside the value: a tag such as +12%, or a note such as "p50 1.1 s". */
  readonly aside?: ReactNode;
  /** Below: a small chart with its own text alternative. */
  readonly chart?: ReactNode;
  /** "ok" colours a healthy value, such as a short freshness lag. */
  readonly tone?: "default" | "ok";
}

/** One metric inside a MetricStrip: label, a large tabular value, and optional aside and chart. */
export function Metric({ label, value, aside, chart, tone = "default" }: MetricProps) {
  return (
    <div className={styles.metric}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.figure}>
        <span className={classNames(styles.value, tone === "ok" && styles.ok)}>{value}</span>
        {aside === undefined ? null : <span className={styles.aside}>{aside}</span>}
      </dd>
      {chart === undefined ? null : <dd className={styles.chart}>{chart}</dd>}
    </div>
  );
}
