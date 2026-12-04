/**
 * Numbers, sizes and times for the visualisations, in the browser's locale. bigint values arrive
 * as strings and are formatted from the string, never through a JavaScript number.
 */

const integer = new Intl.NumberFormat();
const oneDecimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const tenths = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });
const clock = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const hourMinute = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const dayMonth = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const full = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "long" });

/** A count, such as `1,204`. Strings are formatted exactly. */
export function formatCount(value: number | string): string {
  return integer.format(value as number | `${number}`);
}

/** A share from 0 to 1 as a percentage, such as `4.7%`. */
export function formatPercent(share: number): string {
  return percent.format(share);
}

/**
 * A decimal string, such as `184,999.00`, grouped in the browser's locale with its scale kept.
 * Exact, since Intl formats the string itself. Anything else, such as a date, comes back as it is.
 */
export function formatDecimal(value: string): string {
  const match = /^-?\d+(?:\.(\d+))?$/.exec(value);
  if (match === null) {
    return value;
  }
  const scale = match[1]?.length ?? 0;
  const format = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: scale,
    maximumFractionDigits: scale,
  });
  return format.format(value as `${number}`);
}

const UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"] as const;

/** A byte count, such as `942.2 MB`, in powers of 1,024. Exact for byte counts past 2^53. */
export function formatBytes(value: number | string): string {
  const bytes = BigInt(value);
  let unit = 0;
  let divisor = 1n;
  while (bytes >= divisor * 1024n && unit < UNITS.length - 1) {
    divisor *= 1024n;
    unit += 1;
  }
  const tenths = (bytes * 10n + divisor / 2n) / divisor;
  return `${oneDecimal.format(Number(tenths) / 10)} ${UNITS[unit]}`;
}

/** Milliseconds to three figures: `18 ms` under a second, then `1.03 s`, `12.4 s` or `120 s`. */
export function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${integer.format(Math.round(milliseconds))} ms`;
  }
  const seconds = milliseconds / 1000;
  if (seconds < 10) {
    return `${twoDecimals.format(seconds)} s`;
  }
  return seconds < 100 ? `${tenths.format(seconds)} s` : `${integer.format(Math.round(seconds))} s`;
}

/** A timestamp's local clock time, such as `13:58:44`. */
export function formatClock(timestamp: string): string {
  return clock.format(new Date(timestamp));
}

/** A timestamp's hours and minutes, for axis labels. */
export function formatHourMinute(timestamp: string | number): string {
  return hourMinute.format(new Date(timestamp));
}

/** A timestamp's day and month, for long ranges. */
export function formatDay(timestamp: string | number): string {
  return dayMonth.format(new Date(timestamp));
}

/** The whole timestamp with its offset, for the title shown on hover. */
export function formatFull(timestamp: string): string {
  return full.format(new Date(timestamp));
}

/** `1 snapshot`, `12 snapshots`. */
export function plural(count: number, one: string, many: string): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}
