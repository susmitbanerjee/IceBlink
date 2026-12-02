import type { ReactNode } from "react";
import { classNames } from "./classNames";
import styles from "./Dot.module.css";

/** A dot's colour. The text beside it carries the meaning. */
export type DotTone = "ok" | "warn" | "err" | "accent" | "violet" | "neutral";

interface DotProps {
  readonly tone: DotTone;
  /** The state in words, such as "Healthy". A dot never stands alone. */
  readonly children: ReactNode;
}

/** A 7px status square beside the state it shows. */
export function Dot({ tone, children }: DotProps) {
  return (
    <span className={styles.status}>
      <span className={classNames(styles.dot, styles[tone])} aria-hidden="true" />
      {children}
    </span>
  );
}
