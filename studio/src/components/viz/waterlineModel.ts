import type { Snapshot } from "../../api/types.gen";
import { formatClock, formatCount, formatDay, formatHourMinute, plural } from "./format";
import type { LinearScale } from "./scale";

/** How far back the waterline looks. */
export type WaterlineRange = "1h" | "24h" | "7d" | "30d";

export const RANGE_MS: Readonly<Record<WaterlineRange, number>> = {
  "1h": 3_600_000,
  "24h": 86_400_000,
  "7d": 7 * 86_400_000,
  "30d": 30 * 86_400_000,
};

/** Ticks closer than this many pixels share one tick. */
export const MIN_GAP = 4;

/** One tick: one snapshot, or a bucket of snapshots too close together to draw apart. */
export interface Tick {
  readonly x: number;
  /** Oldest first. */
  readonly snapshots: readonly Snapshot[];
  readonly pinned: boolean;
  /** Holds a compaction, overwrite or delete, not only appends. */
  readonly rewrite: boolean;
}

/** The ticks for snapshots committed between `from` and `to`, left to right. */
export function bucketTicks(
  snapshots: readonly Snapshot[],
  pinnedId: string,
  scale: LinearScale,
): Tick[] {
  const [from, to] = scale.domain;
  const inRange = snapshots
    .map((snapshot) => ({ snapshot, time: Date.parse(snapshot.committedAt) }))
    .filter(({ time }) => time >= from && time <= to)
    .sort((a, b) => a.time - b.time);
  const buckets: { key: number; items: typeof inRange }[] = [];
  for (const item of inRange) {
    const key = Math.floor(scale.map(item.time) / MIN_GAP);
    const last = buckets[buckets.length - 1];
    if (last !== undefined && last.key === key) {
      last.items.push(item);
    } else {
      buckets.push({ key, items: [item] });
    }
  }
  return buckets.map(({ items }) => {
    const pinned = items.find(({ snapshot }) => snapshot.id === pinnedId);
    const anchor = pinned ?? items[items.length - 1] ?? items[0];
    return {
      x: anchor === undefined ? 0 : scale.map(anchor.time),
      snapshots: items.map(({ snapshot }) => snapshot),
      pinned: pinned !== undefined,
      rewrite: items.some(({ snapshot }) => snapshot.operation !== "append"),
    };
  });
}

/** Snapshots committed after `since`, up to and including `until`. */
export function countBetween(snapshots: readonly Snapshot[], since: number, until: number): number {
  return snapshots.filter((snapshot) => {
    const time = Date.parse(snapshot.committedAt);
    return time > since && time <= until;
  }).length;
}

function sum(values: readonly string[]): bigint {
  return values.reduce((total, value) => total + BigInt(value), 0n);
}

/** What a tick holds, in words: its label, and the lines of its tooltip. */
export function describeTick(tick: Tick): string[] {
  const [first] = tick.snapshots;
  const last = tick.snapshots[tick.snapshots.length - 1];
  if (first === undefined || last === undefined) {
    return [];
  }
  if (tick.snapshots.length === 1) {
    return [
      `Snapshot ${first.id}${tick.pinned ? ", pinned" : ""}`,
      `Committed ${formatClock(first.committedAt)}, ${first.operation}`,
      `${plural(first.addedFiles, "file", "files")} added, ${formatCount(first.addedRows)} rows added`,
    ];
  }
  const files = tick.snapshots.reduce((total, snapshot) => total + snapshot.addedFiles, 0);
  return [
    `${plural(tick.snapshots.length, "snapshot", "snapshots")}, ${first.id} to ${last.id}${tick.pinned ? ", one pinned" : ""}`,
    `Committed ${formatClock(first.committedAt)} to ${formatClock(last.committedAt)}`,
    `${plural(files, "file", "files")} added, ${formatCount(sum(tick.snapshots.map((s) => s.addedRows)).toString())} rows added`,
  ];
}

/**
 * The axis label for a tick that holds a rewrite, such as "03:10 compaction": the time of the
 * rewrite itself, not of the bucket it shares with appends.
 */
export function rewriteLabel(tick: Tick): string | undefined {
  const rewrite = tick.snapshots.find((snapshot) => snapshot.operation !== "append");
  if (rewrite === undefined) {
    return undefined;
  }
  const name = rewrite.operation === "replace" ? "compaction" : rewrite.operation;
  return `${formatHourMinute(rewrite.committedAt)} ${name}`;
}

/** The left-hand axis label: where the range starts. */
export function rangeStartLabel(range: WaterlineRange, from: number): string {
  if (range === "7d" || range === "30d") {
    return formatDay(from);
  }
  return range === "24h" ? `yesterday ${formatHourMinute(from)}` : formatHourMinute(from);
}
