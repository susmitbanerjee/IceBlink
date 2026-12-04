import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatClock,
  formatCount,
  formatDecimal,
  formatDuration,
  formatPercent,
  plural,
} from "./format";

const n = new Intl.NumberFormat();

describe("format", () => {
  it("formats bigint counts from their strings, exactly", () => {
    expect(formatCount("18446744073709551615")).toBe(
      n.format("18446744073709551615" as `${number}`),
    );
    expect(formatCount(1204)).toBe(n.format(1204));
  });

  it.each([
    [0, 0, "B"],
    [1023, 1023, "B"],
    [1024, 1, "KB"],
    [987_918_755, 942.2, "MB"],
    ["126701535232", 118, "GB"],
    ["18446744073709551615", 16, "EB"],
  ])("formats %j bytes as %d %s", (bytes, amount, unit) => {
    expect(formatBytes(bytes)).toBe(`${n.format(amount)} ${unit}`);
  });

  it.each([
    ["184999.00", 2],
    ["-1250.5", 1],
    ["98765432109876543210.12", 2],
    ["0", 0],
  ])("groups the decimal %s exactly, keeping its %d decimal places", (value, scale) => {
    const decimal = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: scale,
      maximumFractionDigits: scale,
    });
    expect(formatDecimal(value)).toBe(decimal.format(value as `${number}`));
  });

  it.each(["2026-11-18", "abc", "1e5", ""])(
    "leaves %j, which is not a plain decimal, as it is",
    (value) => {
      expect(formatDecimal(value)).toBe(value);
    },
  );

  it("formats durations in ms under a second and seconds from there", () => {
    const seconds = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    expect([formatDuration(18), formatDuration(952.4)]).toEqual(["18 ms", "952 ms"]);
    expect(formatDuration(1031.4)).toBe(`${seconds.format(1.0314)} s`);
    expect([formatDuration(12_400), formatDuration(120_000)]).toEqual([
      `${new Intl.NumberFormat(undefined, { minimumFractionDigits: 1 }).format(12.4)} s`,
      "120 s",
    ]);
  });

  it("shows clock times on a 24-hour clock in the page's time zone", () => {
    expect(formatClock("2026-11-18T13:58:44+05:30")).toBe("13:58:44");
  });

  it("formats shares and plurals", () => {
    expect(formatPercent(57 / 1204)).toBe(
      new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(
        57 / 1204,
      ),
    );
    expect([plural(1, "snapshot", "snapshots"), plural(12, "snapshot", "snapshots")]).toEqual([
      "1 snapshot",
      "12 snapshots",
    ]);
  });
});
