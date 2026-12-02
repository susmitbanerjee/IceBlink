import type { InputHTMLAttributes } from "react";
import type { GalleryStateProps } from "./Button";
import { Icon } from "./Icon";
import { Kbd } from "./Kbd";
import styles from "./Search.module.css";
import { VisuallyHidden } from "./VisuallyHidden";

interface SearchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "type">,
    GalleryStateProps {
  /** What is searched, such as "Search Studio". Screen readers hear it. */
  readonly label: string;
  /**
   * A shortcut that focuses the field: the keys drawn at its end, such as "⌘K", and the same in
   * aria-keyshortcuts form, such as "Meta+K", which screen readers announce.
   */
  readonly shortcut?: { readonly keys: string; readonly aria: string };
}

/** A search field marked by its magnifier and placeholder text. */
export function Search({ label, shortcut, placeholder = "Search", ...rest }: SearchProps) {
  return (
    <label className={styles.search}>
      <span className={styles.icon}>
        <Icon name="search" size="small" />
      </span>
      <VisuallyHidden>{label}</VisuallyHidden>
      <input
        type="search"
        className={styles.input}
        placeholder={placeholder}
        aria-keyshortcuts={shortcut?.aria}
        {...rest}
      />
      {shortcut === undefined ? null : (
        <span aria-hidden="true">
          <Kbd keys={shortcut.keys} />
        </span>
      )}
    </label>
  );
}
