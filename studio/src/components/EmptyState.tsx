import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";
import { Icon } from "./Icon";

interface EmptyStateProps {
  /** What isn't here, such as "No queries yet". */
  readonly title: string;
  /** Why, and how to fill it. */
  readonly children: ReactNode;
  /** A button that fills it, such as "Connect a client". */
  readonly action?: ReactNode;
}

/** The empty state of a view: what isn't here, why, and what to do. */
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span className={styles.icon}>
        <Icon name="empty" />
      </span>
      <p className={styles.title}>{title}</p>
      <div className={styles.body}>{children}</div>
      {action === undefined ? null : <div className={styles.action}>{action}</div>}
    </div>
  );
}
