import type { QuerySummary } from "../../api/types.gen";
import { tablesText } from "../../components/queryLabels";
import type { TagTone } from "../../components/Tag";
import { formatDuration, plural } from "../../components/viz/format";

const integer = new Intl.NumberFormat();
const tenths = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A span of seconds in its largest whole unit: `42 s`, `7 min`, `5 h`, `3 days`. */
export function formatSpan(seconds: number): string {
  if (seconds < 60) {
    return `${integer.format(Math.floor(seconds))} s`;
  }
  if (seconds < 3600) {
    return `${integer.format(Math.floor(seconds / 60))} min`;
  }
  if (seconds < 86_400) {
    return `${integer.format(Math.floor(seconds / 3600))} h`;
  }
  const days = Math.floor(seconds / 86_400);
  return `${integer.format(days)} ${days === 1 ? "day" : "days"}`;
}

/** How old the data on screen is: `updated just now`, `updated 4 s ago`. */
export function updatedText(ageMs: number): string {
  return ageMs < 1000 ? "updated just now" : `updated ${formatSpan(ageMs / 1000)} ago`;
}

/** A latency as the metric strip shows it: `412 ms`, or `1.9 s`. */
export function formatLatency(milliseconds: number): string {
  return milliseconds < 1000
    ? `${integer.format(Math.round(milliseconds))} ms`
    : `${tenths.format(milliseconds / 1000)} s`;
}

/** Queries a minute to one decimal, such as `6.0`. */
export function formatRate(perMinute: number): string {
  return tenths.format(perMinute);
}

/** How far a table's snapshot is behind its latest commit, in words and a tag's tone. */
export function freshness(lagSeconds: number): readonly [string, TagTone] {
  if (lagSeconds < 30) {
    return ["Current", "ok"];
  }
  return lagSeconds < 300 ? ["Behind", "warn"] : ["Stale", "err"];
}

/** One recent query in a sentence, such as `bi-reader read 57 files of sales.orders in 1.03 s`. */
export function querySentence(query: QuerySummary): string {
  const who = query.principal;
  const tables = tablesText(query);
  const time = formatDuration(query.elapsedMs);
  switch (query.status) {
    case "ok":
      return `${who} read ${plural(query.filesRead, "file", "files")} of ${tables} in ${time}`;
    case "running":
      return `${who} is reading ${tables}, ${time} so far`;
    case "refused":
      return `${who} asked for ${tables} · refused by policy`;
    case "timeout":
      return `${who} · ${tables} · stopped at ${time}`;
    case "failed":
      return `${who} · ${tables} · failed after ${time}`;
    case "cancelled":
      return `${who} · ${tables} · cancelled after ${time}`;
  }
}
