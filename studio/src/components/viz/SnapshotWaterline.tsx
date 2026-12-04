import { type KeyboardEvent, useId, useMemo, useState } from "react";
import type { Snapshot } from "../../api/types.gen";
import { DataTable } from "../DataTable";
import { Segmented } from "../Segmented";
import { ChartFigure } from "./ChartFigure";
import { ChartTooltip } from "./ChartTooltip";
import { formatClock, formatFull, plural } from "./format";
import styles from "./SnapshotWaterline.module.css";
import { linearScale } from "./scale";
import { useContainerWidth } from "./useContainerWidth";
import {
  bucketTicks,
  countBetween,
  describeTick,
  RANGE_MS,
  rangeStartLabel,
  rewriteLabel,
  type WaterlineRange,
} from "./waterlineModel";

interface SnapshotWaterlineProps {
  /** The table's snapshots, from GET /tables/{ns}/{table}/snapshots. */
  readonly snapshots: readonly Snapshot[];
  /** The snapshot queries read, marked and labelled. */
  readonly pinnedId: string;
  /** The right-hand edge, normally the time the data was fetched. */
  readonly now: string;
  readonly initialRange?: WaterlineRange;
}

const RANGES = [
  { value: "1h", label: "1h" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
] as const;
const HEIGHT = 86;
const PAD = 8;
const CHIP = 124;
const COLUMNS = [
  { key: "id", label: "Snapshot", mono: true },
  { key: "committed", label: "Committed", mono: true },
  { key: "operation", label: "Operation" },
  { key: "files", label: "Files added", numeric: true },
  { key: "rows", label: "Rows added", numeric: true },
] as const;

/** A table's snapshots on a time axis: when each committed, and which one queries read. */
export function SnapshotWaterline({
  snapshots,
  pinnedId,
  now,
  initialRange = "24h",
}: SnapshotWaterlineProps) {
  const id = useId();
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const [range, setRange] = useState<WaterlineRange>(initialRange);
  const [active, setActive] = useState<number | undefined>();
  const [showTip, setShowTip] = useState(false);
  const end = Date.parse(now);
  const scale = useMemo(
    () => linearScale([end - RANGE_MS[range], end], [PAD, width - PAD]),
    [end, range, width],
  );
  const ticks = useMemo(
    () => bucketTicks(snapshots, pinnedId, scale),
    [snapshots, pinnedId, scale],
  );
  const pinned = snapshots.find((snapshot) => snapshot.id === pinnedId);
  const pinnedTick = ticks.find((tick) => tick.pinned);
  const recent = plural(
    countBetween(snapshots, end - RANGE_MS["1h"], end),
    "snapshot",
    "snapshots",
  );
  const summary =
    pinned === undefined
      ? `No snapshot is pinned. ${recent} in the last hour.`
      : `Reading snapshot ${pinned.id}, committed ${formatClock(pinned.committedAt)}. ${recent} in the last hour.`;
  const current = active === undefined ? undefined : ticks[Math.min(active, ticks.length - 1)];
  const rewrite = ticks.find((tick) => tick.rewrite && tick.x > 80 && tick.x < width - 80);
  const defaultIndex = Math.max(
    0,
    pinnedTick === undefined ? ticks.length - 1 : ticks.indexOf(pinnedTick),
  );

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = ticks.length - 1;
    const from = active ?? defaultIndex;
    const next = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 0, End: last }[event.key];
    if (next === undefined || last < 0) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(last, next)));
    setShowTip(true);
  }

  const rows = snapshots
    .filter((snapshot) => Date.parse(snapshot.committedAt) >= end - RANGE_MS[range])
    .map((snapshot) => ({
      id: snapshot.id,
      committed: formatClock(snapshot.committedAt),
      operation: snapshot.operation,
      files: String(snapshot.addedFiles),
      rows: snapshot.addedRows,
    }));

  return (
    <ChartFigure
      summary={summary}
      controls={
        <Segmented
          label="Range"
          options={RANGES}
          value={range}
          onChange={(value) => {
            setRange(value);
            setActive(undefined);
          }}
        />
      }
      table={
        <DataTable
          label="Snapshots"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.id ?? ""}
          height={320}
          selectedKey={pinnedId}
        />
      }
    >
      <div
        ref={ref}
        className={styles.chart}
        role="listbox"
        aria-label={`Snapshots in the last ${range}`}
        aria-activedescendant={
          current === undefined ? undefined : `${id}-${ticks.indexOf(current)}`
        }
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => {
          setActive((index) => index ?? defaultIndex);
          setShowTip(ticks.length > 0);
        }}
        onBlur={() => setShowTip(false)}
        onMouseMove={(event) => {
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          const nearest = ticks.reduce(
            (best, tick, index) =>
              Math.abs(tick.x - x) < Math.abs((ticks[best]?.x ?? 0) - x) ? index : best,
            0,
          );
          setActive(nearest);
          setShowTip(ticks.length > 0);
        }}
        onMouseLeave={() => setShowTip(false)}
      >
        <svg className={styles.svg} width={width} height={HEIGHT} role="none">
          <rect className={styles.water} x={0} y={52} width={width} height={2} />
          <rect className={styles.band} x={0} y={54} width={width} height={18} />
          {ticks.map((tick, index) => (
            <g
              key={tick.snapshots[0]?.id ?? index}
              id={`${id}-${index}`}
              role="option"
              aria-selected={tick === current}
              aria-label={describeTick(tick).join(". ")}
            >
              <rect
                className={tick === current ? `${styles.tick} ${styles.active}` : styles.tick}
                x={tick.x - 0.9}
                y={tick.snapshots.length > 1 ? 38 : 43}
                width={1.8}
                height={tick.snapshots.length > 1 ? 14 : 9}
              />
              {tick.rewrite ? (
                <rect
                  className={styles.rewrite}
                  x={tick.x - 5}
                  y={28}
                  width={10}
                  height={10}
                  transform={`rotate(45 ${tick.x} 33)`}
                />
              ) : null}
            </g>
          ))}
          {/* Decoration sits in nested svgs, not g: Biome can't tell a g isn't focusable. */}
          {pinned !== undefined && pinnedTick !== undefined ? (
            <svg aria-hidden="true" overflow="visible">
              <line className={styles.pin} x1={pinnedTick.x} x2={pinnedTick.x} y1={14} y2={72} />
              <rect
                className={styles.chip}
                x={Math.min(Math.max(pinnedTick.x - CHIP / 2, 0), width - CHIP)}
                y={0}
                width={CHIP}
                height={22}
              />
              <text
                className={styles.chipText}
                x={Math.min(Math.max(pinnedTick.x, CHIP / 2), width - CHIP / 2)}
                y={15}
                textAnchor="middle"
              >
                <title>{formatFull(pinned.committedAt)}</title>
                {`${pinned.id} · ${formatClock(pinned.committedAt)}`}
              </text>
            </svg>
          ) : null}
          <svg aria-hidden="true" overflow="visible" className={styles.axis}>
            <text x={0} y={84}>
              {rangeStartLabel(range, end - RANGE_MS[range])}
            </text>
            {rewrite === undefined ? null : (
              <text x={rewrite.x} y={84} textAnchor="middle">
                {rewriteLabel(rewrite)}
              </text>
            )}
            <text x={width} y={84} textAnchor="end">
              now
            </text>
          </svg>
        </svg>
        {showTip && current !== undefined ? (
          <ChartTooltip x={current.x} y={44} width={width}>
            {describeTick(current).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </ChartTooltip>
        ) : null}
      </div>
    </ChartFigure>
  );
}
