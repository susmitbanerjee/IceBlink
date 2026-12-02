import type { ReactNode } from "react";
import { classNames } from "./classNames";
import styles from "./Tag.module.css";

/** What a tag's colour stands for. The text always says it too. */
export type TagTone = "ok" | "warn" | "err" | "accent" | "violet" | "neutral";

interface TagProps {
  readonly tone?: TagTone;
  readonly children: ReactNode;
}

/** A short status or kind, in mono capitals on a tinted chip, such as PASS or SNAPSHOT. */
export function Tag({ tone = "neutral", children }: TagProps) {
  return (
    <span className={classNames(styles.tag, styles[tone])}>
      <span className={styles.text}>{children}</span>
    </span>
  );
}
