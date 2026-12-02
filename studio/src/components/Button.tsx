import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";
import { classNames } from "./classNames";
import { Icon, type IconName } from "./Icon";

/** Shows a state in the dev gallery without a mouse or keyboard. */
export interface GalleryStateProps {
  readonly "data-hover"?: boolean;
  readonly "data-focus"?: boolean;
}

interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className">,
    GalleryStateProps {
  /** primary: ink, the one filled button. default: surface with a control border. quiet: no box. */
  readonly variant?: "primary" | "default" | "quiet";
  readonly size?: "default" | "small";
  readonly icon?: IconName | undefined;
}

/** A button in one of Whiteout's three weights. Without children, pass aria-label. */
export function Button({
  variant = "default",
  size = "default",
  icon,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const className = classNames(
    styles.button,
    styles[variant],
    size === "small" && styles.small,
    children === undefined && styles.iconOnly,
  );
  return (
    <button type={type} className={className} {...rest}>
      {icon === undefined ? null : <Icon name={icon} size="small" />}
      {children}
    </button>
  );
}
