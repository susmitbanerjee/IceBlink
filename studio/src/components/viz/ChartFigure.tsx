import { type ReactNode, useId, useState } from "react";
import { Button } from "../Button";
import styles from "./ChartFigure.module.css";

interface ChartFigureProps {
  /** One line saying what the picture shows, in words. Its caption and its text alternative. */
  readonly summary: string;
  /** The same numbers as a table, shown instead of the picture on request. */
  readonly table: ReactNode;
  /** Controls beside the toggle, such as range buttons or a legend. */
  readonly controls?: ReactNode;
  /** The picture. */
  readonly children: ReactNode;
}

/** A chart with its one-line summary and a "Show as table" toggle that swaps in the numbers. */
export function ChartFigure({ summary, table, controls, children }: ChartFigureProps) {
  const [asTable, setAsTable] = useState(false);
  const captionId = useId();
  return (
    <figure className={styles.figure} aria-labelledby={captionId}>
      <figcaption id={captionId} className={styles.summary}>
        {summary}
      </figcaption>
      <div className={styles.actions}>
        {controls}
        <Button
          size="small"
          variant="quiet"
          aria-pressed={asTable}
          onClick={() => setAsTable(!asTable)}
        >
          Show as table
        </Button>
      </div>
      <div className={styles.body}>{asTable ? table : children}</div>
    </figure>
  );
}
