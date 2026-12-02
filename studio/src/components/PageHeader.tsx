import { Fragment, type ReactNode } from "react";
import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  readonly title: string;
  /** Where the page sits, outermost first, such as ["Catalog", "glue", "sales"]. */
  readonly breadcrumbs?: readonly string[];
  /** One line under the title, such as where the data comes from. */
  readonly lead?: ReactNode;
  /** Buttons on the right; at most one primary. */
  readonly actions?: ReactNode;
}

/** The top of every page: mono breadcrumbs, title, lead and actions, on a 16px dot grid. */
export function PageHeader({ title, breadcrumbs, lead, actions }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        {breadcrumbs === undefined || breadcrumbs.length === 0 ? null : (
          <nav aria-label="Breadcrumb">
            <ol className={styles.breadcrumbs}>
              {breadcrumbs.map((crumb, index) => (
                <Fragment key={`${index}-${crumb}`}>
                  {index === 0 ? null : (
                    <li className={styles.separator} aria-hidden="true">
                      /
                    </li>
                  )}
                  <li>{crumb}</li>
                </Fragment>
              ))}
            </ol>
          </nav>
        )}
        <h1 className={styles.title}>{title}</h1>
        {lead === undefined ? null : <p className={styles.lead}>{lead}</p>}
      </div>
      {actions === undefined ? null : <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
