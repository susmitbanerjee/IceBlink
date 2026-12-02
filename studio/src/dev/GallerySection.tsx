import { type ReactNode, useId } from "react";
import styles from "./GallerySection.module.css";

interface GallerySectionProps {
  /** "01", "02" and so on, as the system sheet numbers its sections. */
  readonly number: string;
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}

/** One gallery section, laid out like the Whiteout system sheet: a note on the left, specimens on the right. */
export function GallerySection({ number, title, description, children }: GallerySectionProps) {
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId} data-gallery-section={title}>
      <div className={styles.note}>
        <span className={styles.number}>{number}</span>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.description}>{description}</p>
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
