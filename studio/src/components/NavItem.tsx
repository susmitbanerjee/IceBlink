import { Link } from "wouter";
import type { GalleryStateProps } from "./Button";
import { Icon, type IconName } from "./Icon";
import styles from "./NavItem.module.css";

interface NavItemProps extends GalleryStateProps {
  /** Path under /studio, such as "/sql". */
  readonly href: string;
  readonly label: string;
  readonly icon: IconName;
  /** A count in mono at the end, such as the number of tables. Already formatted. */
  readonly count?: string;
  readonly active: boolean;
}

/** One sidebar link. The active one is a white tab with a hairline and ink text. */
export function NavItem({ href, label, icon, count, active, ...state }: NavItemProps) {
  return (
    <Link href={href} className={styles.item} aria-current={active ? "page" : undefined} {...state}>
      <Icon name={icon} />
      <span className={styles.label}>{label}</span>
      {count === undefined ? null : (
        <>
          {" "}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </Link>
  );
}
