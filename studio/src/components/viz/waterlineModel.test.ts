import { describe, expect, it } from "vitest";
import { salesOrdersSnapshots } from "../../fixtures/fixtures.gen";
import { manySnapshots, STORY_NOW } from "../../fixtures/viz";
import { linearScale } from "./scale";
import {
  bucketTicks,
  countBetween,
  describeTick,
  MIN_GAP,
  RANGE_MS,
  rangeStartLabel,
  rewriteLabel,
} from "./waterlineModel";

const NOW = Date.parse(STORY_NOW);

describe("bucketTicks", () => {
  it("gives each snapshot its own tick when they are far apart", () => {
    const scale = linearScale([NOW - RANGE_MS["1h"], NOW], [8, 1272]);
    const ticks = bucketTicks(salesOrdersSnapshots.snapshots, "8841", scale);
    expect(ticks).toHaveLength(12);
    expect(ticks.every((tick) => tick.snapshots.length === 1)).toBe(true);
    expect(ticks.filter((tick) => tick.pinned).map((tick) => tick.snapshots[0]?.id)).toEqual([
      "8841",
    ]);
  });

  it("buckets 10,000 snapshots into ticks at least MIN_GAP pixels apart, losing none", () => {
    const snapshots = manySnapshots(10_000);
    const scale = linearScale([NOW - RANGE_MS["7d"], NOW], [8, 352]);
    const ticks = bucketTicks(snapshots, "100000", scale);
    expect(ticks.length).toBeLessThanOrEqual(344 / MIN_GAP + 1);
    expect(ticks.reduce((total, tick) => total + tick.snapshots.length, 0)).toBe(10_000);
    expect(ticks.filter((tick) => tick.rewrite)).toHaveLength(1);
    expect(ticks[ticks.length - 1]?.pinned).toBe(true);
  });

  it("leaves out snapshots outside the range", () => {
    const scale = linearScale([NOW - RANGE_MS["1h"], NOW], [0, 100]);
    expect(
      bucketTicks(manySnapshots(120), "x", scale).reduce((n, tick) => n + tick.snapshots.length, 0),
    ).toBe(61);
  });
});

describe("countBetween and describeTick", () => {
  it("counts the snapshots in the last hour", () => {
    expect(countBetween(salesOrdersSnapshots.snapshots, NOW - RANGE_MS["1h"], NOW)).toBe(12);
  });

  it("describes one snapshot, and a bucket of many", () => {
    const pinned = salesOrdersSnapshots.snapshots.find((snapshot) => snapshot.id === "8841");
    expect(
      describeTick({ x: 0, snapshots: pinned ? [pinned] : [], pinned: true, rewrite: false })[0],
    ).toBe("Snapshot 8841, pinned");
    const many = manySnapshots(3).reverse();
    expect(describeTick({ x: 0, snapshots: many, pinned: false, rewrite: false })[0]).toBe(
      "3 snapshots, 99998 to 100000",
    );
  });
});

describe("rewriteLabel", () => {
  it("labels a bucket by its compaction's own time, not the bucket's first", () => {
    const scale = linearScale([NOW - RANGE_MS["24h"], NOW], [0, 300]);
    const ticks = bucketTicks(salesOrdersSnapshots.snapshots, "8841", scale);
    const rewrite = ticks.find((tick) => tick.rewrite);
    expect(rewrite?.snapshots.length).toBeGreaterThan(1);
    expect(rewrite === undefined ? undefined : rewriteLabel(rewrite)).toBe("03:10 compaction");
  });

  it("has no label for a tick of appends only", () => {
    expect(
      rewriteLabel({ x: 0, snapshots: manySnapshots(2), pinned: false, rewrite: false }),
    ).toBeUndefined();
  });
});

describe("rangeStartLabel", () => {
  it.each([
    ["1h", "13:03"],
    ["24h", "yesterday 14:03"],
    ["7d", "Nov 11"],
    ["30d", "Oct 19"],
  ] as const)("labels the start of the %s range %j", (range, label) => {
    const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
    const expected = range === "7d" || range === "30d" ? day.format(NOW - RANGE_MS[range]) : label;
    expect(rangeStartLabel(range, NOW - RANGE_MS[range])).toBe(expected);
  });
});
