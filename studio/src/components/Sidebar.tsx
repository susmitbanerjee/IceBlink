import type { ReactNode } from "react";
import { Link } from "wouter";
import type { DestinationGroup } from "../app/destinations";
import { Mark } from "./Mark";
import { NavItem } from "./NavItem";
import styles from "./Sidebar.module.css";
import { Tag } from "./Tag";
import { Wordmark } from "./Wordmark";

interface SidebarProps {
  readonly groups: readonly DestinationGroup[];
  /** The current path under /studio, such as "/sql", so its link is marked as the current page. */
  readonly activePath: string;
  /** Counts beside destinations, by path, already formatted, such as { "/catalog": "42" }. */
  readonly counts?: Readonly<Record<string, string>>;
  /** Under the brand: a search field, for example. */
  readonly top?: ReactNode;
  /** At the bottom: the health and version card. */
  readonly footer?: ReactNode;
}

/** Studio's sidebar on paper with a hairline right edge: brand, destinations and footer. */
export function Sidebar({ groups, activePath, counts = {}, top, footer }: SidebarProps) {
  return (
    <div className={styles.sidebar}>
      <Link href="/" className={styles.brand}>
        <Mark />
        <Wordmark />{" "}
        <span className={styles.product}>
          <Tag>Studio</Tag>
        </span>
      </Link>
      {top === undefined ? null : <div className={styles.top}>{top}</div>}
      <nav aria-label="Studio" className={styles.nav}>
        {groups.map((group) => (
          <div key={group.heading ?? ""} className={styles.group}>
            {group.heading === undefined ? null : (
              <h2 className={styles.heading}>{group.heading}</h2>
            )}
            <ul className={styles.list}>
              {group.destinations.map((destination) => (
                <li key={destination.path}>
                  <NavItem
                    href={destination.path}
                    label={destination.label}
                    icon={destination.icon}
                    active={destination.path === activePath}
                    {...(counts[destination.path] === undefined
                      ? {}
                      : { count: counts[destination.path] })}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {footer === undefined ? null : <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
