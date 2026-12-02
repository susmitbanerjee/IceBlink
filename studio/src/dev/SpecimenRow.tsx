import type { ReactNode } from "react";
import styles from "./SpecimenRow.module.css";

/** Specimens side by side, wrapping as the width allows. */
export function SpecimenRow({ children }: { readonly children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
