import type { ColumnProfile } from "../../api/types.gen";
import { DataTable } from "../DataTable";
import { ChartFigure } from "./ChartFigure";
import styles from "./ColumnHistogram.module.css";
import { formatCount, formatDecimal, formatPercent } from "./format";
import { bandScale, linearScale } from "./scale";
import { useContainerWidth } from "./useContainerWidth";

interface ColumnHistogramProps {
  readonly profile: ColumnProfile;
  /** Every row in the table, to say what share is null. A bigint as a string. */
  readonly rows: string;
  /** "inline": 24px tall, for result-table headers. "full": for column cards. */
  readonly size?: "inline" | "full";
}

/** A share of `part` in `whole`, both bigint strings, without passing through a float until the end. */
function shareOf(part: string, whole: string): number {
  const total = BigInt(whole);
  return total === 0n ? 0 : Number((BigInt(part) * 1_000_000n) / total) / 1_000_000;
}

/** The bars: a histogram's counts, or the top values' counts. */
function bars(profile: ColumnProfile): readonly number[] {
  return profile.histogram?.counts ?? profile.topValues.map((top) => top.count);
}

/** The column's nulls in words: "No nulls", or how many and their share of every row. */
function nullsText(nulls: string, rows: string): string {
  return BigInt(nulls) === 0n
    ? "No nulls"
    : `${formatCount(nulls)} nulls (${formatPercent(shareOf(nulls, rows))})`;
}

/** One line on the column: its spread or its commonest values, and its nulls. */
export function histogramSummary(profile: ColumnProfile, rows: string): string {
  const nulls = nullsText(profile.nulls, rows);
  const { histogram } = profile;
  if (histogram !== null) {
    const counts = histogram.counts;
    const sampled = counts.reduce((sum, count) => sum + count, 0);
    const top = counts.indexOf(Math.max(...counts));
    const edge = (index: number) => formatDecimal(histogram.edges[index] ?? "");
    const share = formatPercent(sampled === 0 ? 0 : (counts[top] ?? 0) / sampled);
    return `${profile.name}: ${formatCount(sampled)} sampled values from ${edge(0)} to ${edge(histogram.edges.length - 1)}, most between ${edge(top)} and ${edge(top + 1)} (${share}). ${nulls}.`;
  }
  const [first, second] = profile.topValues;
  if (first === undefined) {
    return `${profile.name}: no values sampled. ${nulls}.`;
  }
  const then =
    second === undefined ? "" : `, then ${second.value ?? "null"} (${formatPercent(second.share)})`;
  return `${profile.name}: ${first.value ?? "null"} most common (${formatPercent(first.share)})${then}. ${nulls}.`;
}

/** A column's distribution: bars for numbers and dates, top values for text, and its null share. */
export function ColumnHistogram({ profile, rows, size = "full" }: ColumnHistogramProps) {
  const [ref, width] = useContainerWidth<HTMLDivElement>(180);
  const summary = histogramSummary(profile, rows);
  const values = bars(profile);
  const height = size === "inline" ? 24 : 64;
  const band = bandScale(values.length, [0, width], 0.12);
  const y = linearScale([0, Math.max(...values, 1)], [height, 2]);
  const picture = (
    <svg className={styles.svg} width={width} height={height} role="img" aria-label={summary}>
      {values.map((count, index) => (
        <rect
          key={index}
          className={styles.bar}
          x={band.position(index)}
          y={y.map(count)}
          width={band.bandwidth}
          height={height - y.map(count)}
          rx={1.5}
        />
      ))}
    </svg>
  );
  if (size === "inline") {
    return (
      <div ref={ref} className={styles.inline} title={summary}>
        {picture}
      </div>
    );
  }
  const { histogram } = profile;
  const table =
    histogram === null
      ? profile.topValues.map((top) => ({
          value: top.value ?? "null",
          count: String(top.count),
          share: formatPercent(top.share),
        }))
      : histogram.counts.map((count, index) => ({
          value: `${formatDecimal(histogram.edges[index] ?? "")} to ${formatDecimal(histogram.edges[index + 1] ?? "")}`,
          count: String(count),
          share: "",
        }));
  return (
    <ChartFigure
      summary={summary}
      table={
        <DataTable
          label={`${profile.name} distribution`}
          columns={[
            { key: "value", label: histogram === null ? "Value" : "Range", mono: true },
            { key: "count", label: "Count", numeric: true },
            { key: "share", label: "Share" },
          ]}
          rows={table}
          rowKey={(row) => row.value ?? ""}
          height={Math.min(table.length * 46 + 40, 320)}
        />
      }
    >
      <div ref={ref} className={styles.full}>
        {histogram === null ? (
          <ul className={styles.top}>
            {profile.topValues.map((top) => (
              <li key={top.value ?? "null"}>
                <span className={top.value === null ? styles.null : styles.value}>
                  {top.value ?? "null"}
                </span>
                <progress
                  className={styles.share}
                  value={top.share}
                  max={1}
                  aria-label={`${top.value ?? "null"} share`}
                />
                <span className={styles.percent}>{formatPercent(top.share)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {picture}
            <div className={styles.edges} aria-hidden="true">
              <span>{formatDecimal(histogram.edges[0] ?? "")}</span>
              <span>{formatDecimal(histogram.edges[histogram.edges.length - 1] ?? "")}</span>
            </div>
          </>
        )}
        <p className={styles.nulls}>{nullsText(profile.nulls, rows)}</p>
      </div>
    </ChartFigure>
  );
}
