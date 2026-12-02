import type { ReactNode } from "react";
import { classNames } from "./classNames";
import styles from "./KeyValue.module.css";

/** One property: its name, its value, and whether the value is code or data (mono). */
export interface KeyValueItem {
  readonly key: string;
  readonly value: ReactNode;
  readonly mono?: boolean;
}

/** Properties as a description list: mono capital keys beside their values. */
export function KeyValue({ items }: { readonly items: readonly KeyValueItem[] }) {
  return (
    <dl className={styles.list}>
      {items.map((item) => (
        <div key={item.key} className={styles.row}>
          <dt className={styles.key}>{item.key}</dt>
          <dd className={classNames(styles.value, item.mono === true && styles.mono)}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
