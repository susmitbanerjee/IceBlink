import { classNames } from "./classNames";
import styles from "./Kbd.module.css";
import { VisuallyHidden } from "./VisuallyHidden";

interface KbdProps {
  /** The keys, such as "⌘K". */
  readonly keys: string;
  /** How a screen reader should say them, such as "Command K". Symbols need one. */
  readonly label?: string;
  /** "dark" inside a primary (ink) button. */
  readonly tone?: "light" | "dark";
}

/** A keyboard shortcut in mono. With a label, screen readers hear the label, not the symbols. */
export function Kbd({ keys, label, tone = "light" }: KbdProps) {
  const className = classNames(styles.kbd, tone === "dark" && styles.dark);
  if (label === undefined) {
    return <kbd className={className}>{keys}</kbd>;
  }
  return (
    <>
      <span aria-hidden="true">
        <kbd className={className}>{keys}</kbd>
      </span>
      <VisuallyHidden>{label}</VisuallyHidden>
    </>
  );
}
