import { classNames } from "./classNames";
import styles from "./FilterSelect.module.css";
import { Icon } from "./Icon";

/** One choice: its value in the URL and the API, and its words. */
export interface FilterOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

interface FilterSelectProps<T extends string> {
  /** What is filtered, such as "Client": its name, and its text while nothing is chosen. */
  readonly label: string;
  /** The choice that clears the filter, such as "All clients". */
  readonly allLabel: string;
  readonly options: readonly FilterOption<T>[];
  readonly value: T | null;
  readonly onChange: (value: T | null) => void;
}

/**
 * A filter drawn as the boards' quiet menu button: its name, or the choice once one is made.
 * The control is a native select laid over the button, so the keyboard, screen readers and
 * touch get the browser's own menu.
 */
export function FilterSelect<T extends string>(props: FilterSelectProps<T>) {
  const { label, allLabel, options, value, onChange } = props;
  const chosen = options.find((option) => option.value === value);
  return (
    <span className={classNames(styles.filter, chosen !== undefined && styles.set)}>
      <span className={styles.text} aria-hidden="true">
        {chosen?.label ?? label}
      </span>
      <Icon name="chevron-down" size="small" />
      <select
        className={styles.select}
        aria-label={label}
        value={chosen?.value ?? ""}
        onChange={(event) =>
          onChange(options.find((option) => option.value === event.target.value)?.value ?? null)
        }
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
