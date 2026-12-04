import type { ReactNode } from "react";
import { Link } from "wouter";
import styles from "./Button.module.css";
import { classNames } from "./classNames";
import { Icon, type IconName } from "./Icon";

interface ButtonLinkProps {
  /** Path under /studio, such as "/connect", with its query string if any. */
  readonly href: string;
  readonly variant?: "primary" | "default" | "quiet";
  readonly size?: "default" | "small";
  readonly icon?: IconName;
  readonly children: ReactNode;
}

/** A link that goes somewhere in Studio, drawn as a button of the same weights. */
export function ButtonLink({
  href,
  variant = "default",
  size = "default",
  icon,
  children,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={classNames(styles.button, styles[variant], size === "small" && styles.small)}
    >
      {icon === undefined ? null : <Icon name={icon} size="small" />}
      {children}
    </Link>
  );
}
