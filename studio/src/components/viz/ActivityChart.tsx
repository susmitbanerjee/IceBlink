import { useState } from "react";
import type { ClientActivity, OverviewWindow } from "../../api/types.gen";
import { classNames } from "../classNames";
import { DataTable } from "../DataTable";
import styles from "./ActivityChart.module.css";
import { ChartFigure } from "./ChartFigure";
import { ChartTooltip } from "./ChartTooltip";
import { formatCount, formatHourMinute } from "./format";
import { bandScale, linearScale, niceMax, ticks } from "./scale";
import { useContainerWidth } from "./useContainerWidth";

type Client = "psql" | "bi" | "agents" | "slack";

/** Each client in stacking order, bottom first, with its label and colour. */
export const CLIENTS: readonly (readonly [Client, string, string | undefined])[] = [
  ["psql", "psql", styles.psql],
  ["bi", "BI", styles.bi],
  ["agents", "Agents", styles.agents],
  ["slack", "Slack", styles.slack],
];

interface ActivityChartProps {
  readonly buckets: readonly ClientActivity[];
  readonly window: OverviewWindow;
}

const HEIGHT = 180;
const BASE = 158;

/** Queries per time bucket, stacked by client. The legend's buttons show and hide clients. */
export function ActivityChart({ buckets, window }: ActivityChartProps) {
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const [shown, setShown] = useState<ReadonlySet<Client>>(
    () => new Set(CLIENTS.map(([client]) => client)),
  );
  const [hovered, setHovered] = useState<number | undefined>();
  const visible = CLIENTS.filter(([client]) => shown.has(client));
  const totals = buckets.map((bucket) =>
    visible.reduce((sum, [client]) => sum + bucket[client], 0),
  );
  const top = niceMax(Math.max(...totals, 0), 3);
  const band = bandScale(buckets.length, [0, width], 0.3);
  const y = linearScale([0, top], [BASE, 8]);
  const sums = visible.map(
    ([client, label]) => [label, buckets.reduce((sum, bucket) => sum + bucket[client], 0)] as const,
  );
  const busiest = totals.indexOf(Math.max(...totals));
  const total = sums.reduce((sum, [, count]) => sum + count, 0);
  const summary =
    visible.length === 0
      ? "No client is shown. Choose one in the legend."
      : `${formatCount(total)} queries in the last ${window === "1h" ? "hour" : "24 hours"}: ${sums.map(([label, count]) => `${label} ${formatCount(count)}`).join(", ")}. Busiest at ${formatHourMinute(buckets[busiest]?.start ?? 0)}.`;
  const labelEvery = Math.max(1, Math.ceil(buckets.length / Math.max(2, Math.floor(width / 90))));
  const toggle = (client: Client) =>
    setShown((current) => {
      const next = new Set(current);
      if (!next.delete(client)) next.add(client);
      return next;
    });
  const legend = (
    <ul className={styles.legend} aria-label="Clients">
      {CLIENTS.map(([client, label, className]) => (
        <li key={client}>
          <button
            type="button"
            className={styles.filter}
            aria-pressed={shown.has(client)}
            onClick={() => toggle(client)}
          >
            <span className={classNames(styles.swatch, className)} aria-hidden="true" />
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
  const hoveredBucket = hovered === undefined ? undefined : buckets[hovered];

  return (
    <ChartFigure
      summary={summary}
      controls={legend}
      table={
        <DataTable
          label="Queries by client"
          columns={[
            { key: "time", label: "From", mono: true },
            ...CLIENTS.map(([client, label]) => ({ key: client, label, numeric: true })),
            { key: "total", label: "Total", numeric: true },
          ]}
          rows={buckets.map((bucket) => ({
            time: formatHourMinute(bucket.start),
            psql: String(bucket.psql),
            bi: String(bucket.bi),
            agents: String(bucket.agents),
            slack: String(bucket.slack),
            total: String(bucket.psql + bucket.bi + bucket.agents + bucket.slack),
          }))}
          rowKey={(row) => row.time ?? ""}
          height={320}
        />
      }
    >
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: hover only adds a tooltip; the summary and the table give keyboard and screen-reader users the same numbers. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: as above. */}
      <div
        ref={ref}
        className={styles.chart}
        onMouseMove={(event) => {
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          const index = Math.floor(x / band.step);
          setHovered(index >= 0 && index < buckets.length ? index : undefined);
        }}
        onMouseLeave={() => setHovered(undefined)}
      >
        <svg className={styles.svg} width={width} height={HEIGHT} role="img" aria-label={summary}>
          {ticks(0, top, 3)
            .filter((value) => value > 0)
            .map((value) => (
              <line
                key={value}
                className={styles.grid}
                x1={0}
                x2={width}
                y1={y.map(value)}
                y2={y.map(value)}
              />
            ))}
          <line className={styles.base} x1={0} x2={width} y1={BASE} y2={BASE} />
          {buckets.map((bucket, index) => {
            let floor = 0;
            return (
              <g key={bucket.start} className={index === hovered ? styles.hovered : undefined}>
                {visible.map(([client, , className]) => {
                  const from = floor;
                  floor += bucket[client];
                  return (
                    <rect
                      key={client}
                      className={className}
                      x={band.position(index)}
                      y={y.map(floor)}
                      width={band.bandwidth}
                      height={y.map(from) - y.map(floor)}
                    />
                  );
                })}
              </g>
            );
          })}
          <g className={styles.axis}>
            {buckets.map((bucket, index) => {
              const last = index === buckets.length - 1;
              if (index % labelEvery !== 0 && !last) {
                return null;
              }
              // The end labels align to the chart's edges so narrow charts don't clip them.
              const anchor = last ? "end" : index === 0 ? "start" : "middle";
              const x =
                band.position(index) +
                (anchor === "end" ? band.bandwidth : anchor === "middle" ? band.bandwidth / 2 : 0);
              return (
                <text key={bucket.start} x={x} y={175} textAnchor={anchor}>
                  {last ? "now" : formatHourMinute(bucket.start)}
                </text>
              );
            })}
          </g>
        </svg>
        {hoveredBucket === undefined || hovered === undefined ? null : (
          <ChartTooltip
            x={band.position(hovered) + band.bandwidth}
            y={y.map(totals[hovered] ?? 0)}
            width={width}
          >
            <span>{`${formatHourMinute(hoveredBucket.start)}: ${formatCount(totals[hovered] ?? 0)} queries`}</span>
            {visible.map(([client, label]) => (
              <span key={client}>{`${label} ${formatCount(hoveredBucket[client])}`}</span>
            ))}
          </ChartTooltip>
        )}
      </div>
    </ChartFigure>
  );
}
