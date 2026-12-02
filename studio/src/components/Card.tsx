import { type ReactNode, useId } from "react";
import styles from "./Card.module.css";
import { classNames } from "./classNames";

interface CardProps {
  readonly title: string;
  readonly subtitle?: ReactNode;
  /** Buttons or tags on the header's right, such as a quiet "View all". */
  readonly actions?: ReactNode;
  /** The title's heading level in the page outline. */
  readonly level?: 2 | 3;
  /** "flush" leaves the body unpadded, for tables and lists that run edge to edge. */
  readonly padding?: "default" | "flush";
  readonly children: ReactNode;
}

/** A white card with a hairline border: a header (title, subtitle, actions), then its body. */
export function Card({
  title,
  subtitle,
  actions,
  level = 2,
  padding = "default",
  children,
}: CardProps) {
  const titleId = useId();
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <Heading id={titleId} className={styles.title}>
            {title}
          </Heading>
          {subtitle === undefined ? null : <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions === undefined ? null : <div className={styles.actions}>{actions}</div>}
      </div>
      <div className={classNames(styles.body, padding === "flush" && styles.flush)}>{children}</div>
    </section>
  );
}
