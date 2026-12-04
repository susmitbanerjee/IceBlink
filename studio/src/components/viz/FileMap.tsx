import { useMemo, useState } from "react";
import type { FilesResponse } from "../../api/types.gen";
import { classNames } from "../classNames";
import { ChartFigure } from "./ChartFigure";
import { ChartTooltip } from "./ChartTooltip";
import styles from "./FileMap.module.css";
import { FileMapTable } from "./FileMapTable";
import {
  CELLS,
  cellAt,
  cellPaths,
  columnsFor,
  fileOrder,
  outlinePath,
  SIZE_STEPS,
  SMALL_FILE_BYTES,
  sizeStep,
} from "./fileMapModel";
import { formatBytes, formatCount, formatPercent, plural } from "./format";
import { useContainerWidth } from "./useContainerWidth";

interface FileMapProps {
  readonly files: FilesResponse;
  /** "read": the files a query read, against the rest. "size": each file by its size. */
  readonly mode: "read" | "size";
  /** For "read": positions in `files` of the files read, from the query's receipt. */
  readonly readIndexes?: readonly number[];
  readonly cell?: "small" | "large";
  /**
   * Leaves out the caption and the table toggle, for a map inside a view that already gives the
   * same numbers in words and as a table, such as ReceiptPanel. The legend stays.
   */
  readonly bare?: boolean;
}

const SIZE_CLASSES = [styles.size0, styles.size1, styles.size2, styles.size3, styles.size4];
const SIZE_LABELS = ["under 32 MB", "32–64 MB", "64–128 MB", "128–256 MB", "256 MB and over"];

/**
 * One square per data file, by partition then file, wrapping to fit. Drawn as one SVG path per
 * colour, so the DOM holds a handful of elements however many files there are.
 *
 * SVG, not canvas. Measured on 2026-12-02 with the gallery's FileMapBench, which
 * tests/e2e/viz.spec.ts runs (Chromium, dev build with StrictMode, median of 5): 5,000 cells take
 * 28 ms alone and up to 41 ms beside other tests, 10,000 take 41 ms, and 20,000, the most the
 * API lists, take 65 ms. The budget is 50 ms for 5,000, so no canvas path. Two things keep it there: every cell shares one relative
 * path tail (formatting a dozen numbers per cell took 107 ms), and nothing is drawn at the
 * fallback width.
 */
export function FileMap({
  files,
  mode,
  readIndexes = [],
  cell = "large",
  bare = false,
}: FileMapProps) {
  const [ref, width, measured] = useContainerWidth<HTMLDivElement>();
  const [hovered, setHovered] = useState<number | undefined>();
  const geometry = CELLS[cell];
  const order = useMemo(() => fileOrder(files), [files]);
  const read = useMemo(() => new Set(readIndexes), [readIndexes]);
  const columns = columnsFor(width, geometry);
  const step = geometry.size + geometry.gap;
  const height = Math.max(Math.ceil(order.length / columns) * step - geometry.gap, 0);
  const paths = useMemo(() => {
    if (!measured) {
      return [];
    }
    const classOf = (file: number) =>
      mode === "read" ? (read.has(file) ? 1 : 0) : sizeStep(files.sizeBytes[file] ?? 0);
    return cellPaths(order, columns, geometry, classOf, mode === "read" ? 2 : 5);
  }, [measured, order, columns, geometry, mode, read, files]);
  const outline = useMemo(
    () =>
      measured && mode === "size"
        ? outlinePath(
            order,
            columns,
            geometry,
            (file) => (files.sizeBytes[file] ?? 0) < SMALL_FILE_BYTES,
          )
        : "",
    [measured, mode, order, columns, geometry, files],
  );
  const perStep = useMemo(() => {
    const counts = SIZE_LABELS.map(() => 0);
    for (const bytes of files.sizeBytes) {
      const index = sizeStep(bytes);
      counts[index] = (counts[index] ?? 0) + 1;
    }
    return counts;
  }, [files]);
  const small = perStep[0] ?? 0;
  const total = files.sizeBytes.length;
  const sample = files.sampled ? `, an even sample of ${formatCount(files.totalFiles)}` : "";
  const summary =
    mode === "read"
      ? `${formatCount(read.size)} of ${plural(total, "file", "files")} read (${formatPercent(total === 0 ? 0 : read.size / total)})${sample}`
      : `${plural(total, "file", "files")}${sample}; ${formatCount(small)} under ${formatBytes(SMALL_FILE_BYTES)}`;
  const file = hovered === undefined ? undefined : order[hovered];
  const picture = (
    <>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: hover only adds a tooltip; the summary and the table give keyboard and screen-reader users the same numbers. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: as above. */}
      <div
        ref={ref}
        className={styles.map}
        onMouseMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const x = event.clientX - box.left;
          setHovered(cellAt(x, event.clientY - box.top, columns, geometry, order.length));
        }}
        onMouseLeave={() => setHovered(undefined)}
      >
        <svg
          className={styles.svg}
          width={Math.min(width, columns * step)}
          height={height}
          role="img"
          aria-label={summary}
        >
          {paths.map((path, index) => (
            <path
              key={mode === "read" ? ["skipped", "read"][index] : SIZE_LABELS[index]}
              className={
                mode === "read" ? (index === 1 ? styles.read : styles.skipped) : SIZE_CLASSES[index]
              }
              d={path}
            />
          ))}
          {outline === "" ? null : <path className={styles.outline} d={outline} />}
        </svg>
        {hovered !== undefined && file !== undefined ? (
          <ChartTooltip
            x={(hovered % columns) * step + geometry.size}
            y={Math.floor(hovered / columns) * step + geometry.size}
            width={width}
          >
            <span>{`File ${formatCount(file + 1)}${mode === "read" ? (read.has(file) ? ", read" : ", skipped") : ""}`}</span>
            <span>{files.partitions[files.partition[file] ?? 0]}</span>
            <span>{`${formatBytes(files.sizeBytes[file] ?? 0)}, ${formatCount(files.rows[file] ?? 0)} rows`}</span>
          </ChartTooltip>
        ) : null}
      </div>
      <ul className={styles.legend}>
        {mode === "read" ? (
          <>
            <li>
              <span className={classNames(styles.swatch, styles.read)} aria-hidden="true" />
              {`read · ${formatCount(read.size)}`}
            </li>
            <li>
              <span className={classNames(styles.swatch, styles.skipped)} aria-hidden="true" />
              {`skipped · ${formatCount(total - read.size)}`}
            </li>
          </>
        ) : (
          SIZE_LABELS.map((label, index) => (
            <li key={label}>
              <span
                className={classNames(
                  styles.swatch,
                  SIZE_CLASSES[index],
                  index === 0 && styles.small,
                )}
                aria-hidden="true"
              />
              {`${label} · ${formatCount(perStep[index] ?? 0)}`}
            </li>
          ))
        )}
      </ul>
      {mode === "size" ? (
        <p
          className={styles.note}
        >{`Outlined: under the ${formatBytes(SIZE_STEPS[0])} small-file threshold`}</p>
      ) : null}
    </>
  );
  if (bare) {
    return <div>{picture}</div>;
  }
  return (
    <ChartFigure
      summary={summary}
      table={
        <FileMapTable
          files={files}
          order={order}
          mode={mode}
          read={read}
          sizeLabels={SIZE_LABELS}
        />
      }
    >
      {picture}
    </ChartFigure>
  );
}
