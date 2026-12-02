import type { ReactNode } from "react";
import styles from "./Specimen.module.css";

interface SpecimenProps {
  /** The state shown, such as "Hover" or "Long text". */
  readonly label: string;
  readonly children: ReactNode;
}

/** One component in one state, captioned with the state's name. */
export function Specimen({ label, children }: SpecimenProps) {
  return (
    <figure className={styles.specimen}>
      <figcaption className={styles.label}>{label}</figcaption>
      <div className={styles.body}>{children}</div>
    </figure>
  );
}
