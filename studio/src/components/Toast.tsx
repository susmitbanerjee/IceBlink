import { classNames } from "./classNames";
import { Icon } from "./Icon";
import styles from "./Toast.module.css";

/** One short message, such as "Copied sales.orders". */
export interface ToastMessage {
  readonly id: string;
  readonly text: string;
}

interface ToastProps {
  readonly messages: readonly ToastMessage[];
  readonly onDismiss: (id: string) => void;
  /** "inline" keeps it in the page flow, for the dev gallery; the default floats bottom right. */
  readonly placement?: "floating" | "inline";
}

/**
 * Short confirmations, read out politely by screen readers. The live region is always in the
 * page, so a message added later is announced.
 */
export function Toast({ messages, onDismiss, placement = "floating" }: ToastProps) {
  return (
    <ol
      className={classNames(styles.region, placement === "inline" && styles.inline)}
      aria-live="polite"
      aria-label="Notifications"
    >
      {messages.map((message) => (
        <li key={message.id} className={styles.toast}>
          <span className={styles.text}>{message.text}</span>
          <button
            type="button"
            className={styles.dismiss}
            aria-label={`Dismiss: ${message.text}`}
            onClick={() => onDismiss(message.id)}
          >
            <Icon name="close" size="small" />
          </button>
        </li>
      ))}
    </ol>
  );
}
