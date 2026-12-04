import { useDocumentTitle } from "../app/useDocumentTitle";
import { Mark } from "../components/Mark";
import { Wordmark } from "../components/Wordmark";
import { ControlsSection } from "./ControlsSection";
import { DataSection } from "./DataSection";
import { FoundationsSection } from "./FoundationsSection";
import styles from "./Gallery.module.css";
import { LayoutSection } from "./LayoutSection";
import { ShellSection } from "./ShellSection";
import { StatusSection } from "./StatusSection";
import { VizSection } from "./VizSection";

/**
 * The Whiteout component gallery at /studio/dev/gallery: every component in each of its states,
 * laid out like the system sheet. Dev builds only; release builds leave it out entirely.
 */
export function Gallery() {
  useDocumentTitle("Whiteout component gallery");
  return (
    <div className={styles.gallery}>
      <header className={styles.header}>
        <div className={styles.intro}>
          <span className={styles.kicker}>Iceblink Studio · v2 · component gallery</span>
          <h1 className={styles.title}>Whiteout</h1>
          <p className={styles.lead}>
            Polar light on paper: graphite ink, hairline structure, crisp corners and monospaced
            labels. Blink blue appears only where the data is.
          </p>
        </div>
        <span className={styles.brand}>
          <Mark size="large" />
          <Wordmark size="large" />
        </span>
      </header>
      <FoundationsSection />
      <ControlsSection />
      <StatusSection />
      <LayoutSection />
      <DataSection />
      <ShellSection />
      <VizSection />
    </div>
  );
}
