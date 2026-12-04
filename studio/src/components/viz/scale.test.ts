import { describe, expect, it } from "vitest";
import { bandScale, linearScale, niceMax, niceStep, ticks } from "./scale";

describe("linearScale", () => {
  it.each([
    [[0, 100], [0, 1000], 25, 250],
    [[0, 100], [1000, 0], 25, 750],
    [[-50, 50], [0, 200], 0, 100],
    [[10, 10], [0, 200], 10, 100],
    [[1_700_000_000_000, 1_700_000_086_400], [8, 992], 1_700_000_043_200, 500],
  ] as const)("maps %j onto %j: %d → %d", (domain, range, value, position) => {
    const scale = linearScale(domain, range);
    expect(scale.map(value)).toBeCloseTo(position, 6);
  });

  it("inverts what it maps", () => {
    const scale = linearScale([0, 3600], [8, 352]);
    for (const value of [0, 600, 1800, 3600]) {
      expect(scale.invert(scale.map(value))).toBeCloseTo(value, 6);
    }
  });
});

describe("bandScale", () => {
  it.each([
    [24, [0, 760], 0.2, 760 / 24, (760 / 24) * 0.8],
    [12, [0, 360], 0, 30, 30],
    [1, [0, 100], 0.5, 100, 50],
    [0, [0, 100], 0.2, 100, 80],
  ] as const)("%d bands over %j with padding %d", (count, range, padding, step, bandwidth) => {
    const scale = bandScale(count, range, padding);
    expect(scale.step).toBeCloseTo(step, 6);
    expect(scale.bandwidth).toBeCloseTo(bandwidth, 6);
  });

  it("centres each band in its step", () => {
    const scale = bandScale(4, [0, 400], 0.5);
    expect([0, 1, 2, 3].map((index) => scale.position(index))).toEqual([25, 125, 225, 325]);
  });
});

describe("ticks", () => {
  it.each([
    [0, 10, 5, [0, 2, 4, 6, 8, 10]],
    [0, 1, 4, [0, 0.5, 1]],
    [0, 157, 4, [0, 50, 100, 150]],
    [3, 97, 5, [20, 40, 60, 80]],
    [-1, 1, 4, [-1, -0.5, 0, 0.5, 1]],
    [0.1, 0.3, 2, [0.1, 0.2, 0.3]],
    [5, 5, 4, [5]],
    [7, 3, 4, [7]],
  ] as const)("from %d to %d, about %d", (min, max, count, expected) => {
    expect(ticks(min, max, count)).toEqual(expected);
  });

  it("chooses steps of 1, 2 or 5 times a power of ten", () => {
    expect([niceStep(10, 5), niceStep(157, 4), niceStep(0.9, 3), niceStep(86_400, 6)]).toEqual([
      2, 50, 0.5, 20_000,
    ]);
  });

  it("rounds an axis maximum up to a round number", () => {
    expect([niceMax(157), niceMax(8634), niceMax(0), niceMax(1)]).toEqual([200, 10_000, 1, 1]);
  });
});
