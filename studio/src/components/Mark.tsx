import styles from "./Mark.module.css";

interface MarkProps {
  /** "dark" for ink surfaces: the slab turns white and the accent turns accent-3. */
  readonly tone?: "light" | "dark";
  /** "large" is the 40px mark on the system sheet; the default is 24px. */
  readonly size?: "default" | "large";
}

/** The Iceblink mark: a crescent, a slab and its reflection. Decorative; the wordmark names it. */
export function Mark({ tone = "light", size = "default" }: MarkProps) {
  const className = [styles.mark, tone === "dark" ? styles.dark : "", styles[size]].join(" ");
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path className={styles.crescent} d="M2.5 11.6 Q12 2.2 21.5 11.6 Q12 6.9 2.5 11.6 Z" />
      <rect className={styles.slab} x="3.5" y="13.8" width="17" height="4.2" rx="2.1" />
      <rect className={styles.reflection} x="7" y="20" width="10" height="2.4" rx="1.2" />
    </svg>
  );
}
