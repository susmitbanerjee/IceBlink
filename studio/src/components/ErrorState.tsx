import { Button } from "./Button";
import styles from "./ErrorState.module.css";
import { Icon } from "./Icon";

interface ErrorStateProps {
  /** What happened, such as "Studio couldn't load the catalog". */
  readonly title: string;
  /** Why, if known, and what to do next. */
  readonly detail: string;
  /** Tries again. Without it there is no retry button. */
  readonly onRetry?: () => void;
}

/** The error state of a view: what happened, what to do, and a retry button. */
export function ErrorState({ title, detail, onRetry }: ErrorStateProps) {
  return (
    <div className={styles.error} role="alert">
      <span className={styles.icon}>
        <Icon name="alert" />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        <p className={styles.detail}>{detail}</p>
        {onRetry === undefined ? null : (
          <div className={styles.action}>
            <Button size="small" icon="refresh" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
