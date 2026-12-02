import { type InputHTMLAttributes, useId } from "react";
import type { GalleryStateProps } from "./Button";
import { classNames } from "./classNames";
import styles from "./Input.module.css";

interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id">,
    GalleryStateProps {
  /**
   * The visible label above the field. The field's border alone is too faint (1.5:1) to mark a
   * control, so every input carries one.
   */
  readonly label: string;
  /** Why the value was refused and how to fix it. Marks the field invalid. */
  readonly error?: string;
}

/** A text field with its mono capital label above it. */
export function Input({ label, error, ...rest }: InputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        className={classNames(styles.input, error !== undefined && styles.invalid)}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : errorId}
        {...rest}
      />
      {error === undefined ? null : (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
