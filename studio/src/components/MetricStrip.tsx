import type { ReactNode } from "react";
import styles from "./MetricStrip.module.css";

interface MetricStripProps {
  /** What the metrics are about, such as "Today". Screen readers hear it. */
  readonly label: string;
  /** Metric elements. */
  readonly children: ReactNode;
}

/** Metrics side by side in one bordered strip, divided by hairlines; never separate cards. */
export function MetricStrip({ label, children }: MetricStripProps) {
  return (
    <dl className={styles.strip} aria-label={label}>
      {children}
    </dl>
  );
}
