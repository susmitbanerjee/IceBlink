import styles from "./VersionLabel.module.css";
import { VisuallyHidden } from "./VisuallyHidden";

/** The running Iceblink version, as Studio knows it so far. */
export type VersionState =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly version: string };

/** The version line in the sidebar footer: a skeleton, a plain note, or `iceblink 0.1.0`. */
export function VersionLabel({ state }: { readonly state: VersionState }) {
  switch (state.status) {
    case "loading":
      return (
        <span className={styles.skeleton}>
          <VisuallyHidden>Loading the Iceblink version</VisuallyHidden>
        </span>
      );
    case "error":
      return <span className={styles.label}>Version unavailable</span>;
    case "ready":
      return <span className={styles.label}>iceblink {state.version}</span>;
  }
}
