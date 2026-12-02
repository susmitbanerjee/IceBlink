import styles from "./Wordmark.module.css";

interface WordmarkProps {
  /** "dark" for ink surfaces. */
  readonly tone?: "light" | "dark";
  /** "large" is the 30px wordmark on the system sheet; the default is 18px. */
  readonly size?: "default" | "large";
}

/** "iceblink" in Geist 600: "ice" in ink, "blink" in accent. Read as one word. */
export function Wordmark({ tone = "light", size = "default" }: WordmarkProps) {
  const className = [styles.wordmark, styles[size], tone === "dark" ? styles.dark : ""].join(" ");
  return (
    <span className={className}>
      ice<span className={styles.blink}>blink</span>
    </span>
  );
}
