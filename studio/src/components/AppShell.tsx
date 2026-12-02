import type { ReactNode } from "react";
import styles from "./AppShell.module.css";

interface AppShellProps {
  /** The Sidebar. */
  readonly sidebar: ReactNode;
  /** The current screen. */
  readonly children: ReactNode;
}

/** The page frame on paper: a skip link, the sidebar, and the main area beside it. */
export function AppShell({ sidebar, children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <header className={styles.sidebar}>{sidebar}</header>
      <main id="main" className={styles.main} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
