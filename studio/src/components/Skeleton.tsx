import styles from "./Skeleton.module.css";
import { VisuallyHidden } from "./VisuallyHidden";

interface SkeletonProps {
  /** What is loading, such as "Loading tables". Screen readers hear it; nothing else does. */
  readonly label: string;
  /** How many grey lines to draw. */
  readonly lines?: number;
  /** "block" draws one tall shape, for a chart or card body. */
  readonly shape?: "lines" | "block";
}

/** The loading state of a view: grey shapes where the content will be. Never a spinner. */
export function Skeleton({ label, lines = 3, shape = "lines" }: SkeletonProps) {
  return (
    <div className={styles.skeleton} role="status">
      <VisuallyHidden>{label}</VisuallyHidden>
      {shape === "block" ? (
        <span className={styles.block} aria-hidden="true" />
      ) : (
        Array.from({ length: lines }, (_, line) => (
          <span key={line} className={styles.line} aria-hidden="true" />
        ))
      )}
    </div>
  );
}
