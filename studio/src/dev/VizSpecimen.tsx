import type { ReactNode } from "react";
import styles from "./VizSpecimen.module.css";

interface VizSpecimenProps {
  /** The hook tests/e2e/viz.spec.ts screenshots it by. */
  readonly name: string;
  readonly label: string;
  readonly children: ReactNode;
}

/** One visualisation in one state, full width, on a white card. */
export function VizSpecimen({ name, label, children }: VizSpecimenProps) {
  return (
    <div className={styles.viz} data-viz={name}>
      <span className={styles.label}>{label}</span>
      {children}
    </div>
  );
}
