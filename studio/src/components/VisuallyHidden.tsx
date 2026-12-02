import type { ReactNode } from "react";
import styles from "./VisuallyHidden.module.css";

/** Text for screen readers that isn't drawn, such as a label the layout already makes plain. */
export function VisuallyHidden({ children }: { readonly children: ReactNode }) {
  return <span className={styles.hidden}>{children}</span>;
}
