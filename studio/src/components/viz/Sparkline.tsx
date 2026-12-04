import { classNames } from "../classNames";
import { DataTable } from "../DataTable";
import { ChartFigure } from "./ChartFigure";
import { formatDuration, formatHourMinute } from "./format";
import styles from "./Sparkline.module.css";
import { linearScale } from "./scale";

/** One point: when, and the value then; null where the bucket had no queries. */
export interface SparkPoint {
  readonly time: string;
  readonly value: number | null;
}

interface SparklineProps {
  /** What is measured, such as "p95 latency". */
  readonly label: string;
  readonly points: readonly SparkPoint[];
  readonly tone?: "accent" | "violet" | "ok" | "warn";
  /** Inside a Metric, whose value is already text: the line alone, labelled. */
  readonly bare?: boolean;
}

/** `p95 latency: from 1.1 s to 2.4 s, now 1.9 s.` */
export function sparklineSummary(label: string, points: readonly SparkPoint[]): string {
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const last = values[values.length - 1];
  if (last === undefined) {
    return `${label}: no queries in this window.`;
  }
  return `${label}: from ${formatDuration(Math.min(...values))} to ${formatDuration(Math.max(...values))}, now ${formatDuration(last)}.`;
}

/** A small line of one measure over time, such as latency, with its area tinted. */
export function Sparkline({ label, points, tone = "accent", bare = false }: SparklineProps) {
  const summary = sparklineSummary(label, points);
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const x = linearScale([0, Math.max(points.length - 1, 1)], [0, 220]);
  const y = linearScale([Math.min(...values, 0), Math.max(...values, 1)], [40, 6]);
  const line = points.flatMap((point, index) =>
    point.value === null ? [] : [`${x.map(index).toFixed(1)},${y.map(point.value).toFixed(1)}`],
  );
  const picture = (
    <svg
      className={classNames(styles.svg, styles[tone])}
      viewBox="0 0 220 44"
      preserveAspectRatio="none"
      role="img"
      aria-label={summary}
    >
      {line.length > 1 ? (
        <>
          <polygon
            className={styles.area}
            points={`${line[0]?.split(",")[0]},44 ${line.join(" ")} ${line[line.length - 1]?.split(",")[0]},44`}
          />
          <polyline
            className={styles.line}
            points={line.join(" ")}
            vectorEffect="non-scaling-stroke"
          />
        </>
      ) : null}
    </svg>
  );
  if (bare) {
    return picture;
  }
  return (
    <ChartFigure
      summary={summary}
      table={
        <DataTable
          label={label}
          columns={[
            { key: "time", label: "From", mono: true },
            { key: "value", label },
          ]}
          rows={points.map((point) => ({
            time: formatHourMinute(point.time),
            value: point.value === null ? null : formatDuration(point.value),
          }))}
          rowKey={(row) => row.time ?? ""}
          height={Math.min(points.length * 46 + 40, 320)}
        />
      }
    >
      {picture}
    </ChartFigure>
  );
}
