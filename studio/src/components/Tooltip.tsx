import { cloneElement, type KeyboardEvent, type ReactElement, useId, useState } from "react";
import styles from "./Tooltip.module.css";

interface TooltipProps {
  /** The hint, in plain words. Never the only place something important is said. */
  readonly text: string;
  /** One focusable element, such as an icon-only button. The tooltip describes it. */
  readonly children: ReactElement<{ "aria-describedby"?: string }>;
  /** Keeps it open, for the dev gallery. */
  readonly forceOpen?: boolean;
}

/**
 * A hint under its trigger, shown on hover and on keyboard focus. It stays while the pointer is
 * over it and Escape hides it (WCAG 1.4.13).
 */
export function Tooltip({ text, children, forceOpen = false }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  const hide = () => setOpen(false);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      hide();
    }
  };
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: the trigger inside takes focus; this wrapper only hears its events.
    // biome-ignore lint/a11y/noStaticElementInteractions: as above.
    <span
      className={styles.anchor}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={onKeyDown}
    >
      {cloneElement(children, { "aria-describedby": id })}
      <span role="tooltip" id={id} className={styles.tooltip} hidden={!(open || forceOpen)}>
        {text}
      </span>
    </span>
  );
}
