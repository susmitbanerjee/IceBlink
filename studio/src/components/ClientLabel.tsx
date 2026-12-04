import type { ClientKind } from "../api/types.gen";
import styles from "./ClientLabel.module.css";
import { classNames } from "./classNames";
import { CLIENT_LABELS } from "./queryLabels";

/** A kind of client in words, after the square that marks it in the activity chart. */
export function ClientLabel({ client }: { readonly client: ClientKind }) {
  return (
    <span className={styles.client}>
      <span className={classNames(styles.swatch, styles[client])} aria-hidden="true" />
      {CLIENT_LABELS[client]}
    </span>
  );
}
