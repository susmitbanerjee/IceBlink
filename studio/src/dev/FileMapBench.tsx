import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "../components/Button";
import { FileMap } from "../components/viz/FileMap";
import { manyFiles } from "../fixtures/viz";
import styles from "./FileMapBench.module.css";

/**
 * Times FileMap drawing 5,000 cells: from the click to the first moment after React has
 * committed, re-rendered at the measured width and laid the map out. tests/e2e/viz.spec.ts reads
 * the times from the output element and takes the median of five runs.
 */
export function FileMapBench() {
  const files = useMemo(() => manyFiles(5000), []);
  const [run, setRun] = useState(0);
  const [times, setTimes] = useState<readonly number[]>([]);
  const started = useRef(0);
  const holder = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (run === 0) {
      return undefined;
    }
    const timer = setTimeout(() => {
      holder.current?.getBoundingClientRect();
      const elapsed = performance.now() - started.current;
      setTimes((previous) => [...previous, elapsed]);
    }, 0);
    return () => clearTimeout(timer);
  }, [run]);

  const last = times[times.length - 1];
  return (
    <div className={styles.bench}>
      <div className={styles.controls}>
        <Button
          size="small"
          onClick={() => {
            started.current = performance.now();
            setRun((count) => count + 1);
          }}
        >
          Measure 5,000 cells
        </Button>
        <output
          className={styles.result}
          data-file-map-times={times.map((time) => time.toFixed(2)).join(",")}
        >
          {last === undefined
            ? "Not measured yet"
            : `Rendered 5,000 cells in ${last.toFixed(1)} ms (run ${times.length})`}
        </output>
      </div>
      <div ref={holder}>
        {run === 0 ? null : <FileMap key={run} files={files} mode="size" cell="small" />}
      </div>
    </div>
  );
}
