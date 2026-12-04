import type { ClientActivity, OverviewMetrics } from "../../api/types.gen";
import { Metric } from "../../components/Metric";
import { MetricStrip } from "../../components/MetricStrip";
import { Tag } from "../../components/Tag";
import { formatBytes, formatCount, formatPercent } from "../../components/viz/format";
import { Sparkline } from "../../components/viz/Sparkline";
import { formatLatency, formatRate } from "./overviewFormat";

const change = new Intl.NumberFormat(undefined, {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

interface OverviewMetricStripProps {
  readonly metrics: OverviewMetrics;
  readonly activity: readonly ClientActivity[];
}

/** The last 24 hours in four numbers: queries a minute, latency, bytes read, cache hits. */
export function OverviewMetricStrip({ metrics, activity }: OverviewMetricStripProps) {
  const perHour = activity.map((bucket) => ({
    time: bucket.start,
    value: bucket.psql + bucket.bi + bucket.agents + bucket.slack,
  }));
  const p95 = activity.map((bucket) => ({ time: bucket.start, value: bucket.p95Ms }));
  const percent = metrics.queriesChangePercent;
  const hits = metrics.metadataCacheHitPercent;
  return (
    <MetricStrip label="Last 24 hours">
      <Metric
        label="Queries a minute"
        value={formatRate(metrics.queriesPerMinute)}
        aside={
          <>
            {`${formatCount(metrics.queries)} in 24 h `}
            {percent === null ? null : (
              <Tag tone={percent >= 0 ? "ok" : "neutral"}>{change.format(percent / 100)}</Tag>
            )}
          </>
        }
        chart={<Sparkline label="Queries an hour" points={perHour} bare />}
      />
      <Metric
        label="P95 latency"
        value={formatLatency(metrics.p95Ms)}
        aside={`p50 ${formatLatency(metrics.p50Ms)}`}
        chart={<Sparkline label="p95 latency" points={p95} tone="violet" bare />}
      />
      <Metric
        label="Read from storage"
        value={formatBytes(metrics.bytesRead)}
        aside={
          metrics.bytesCopied === "0"
            ? "0 bytes copied"
            : `${formatBytes(metrics.bytesCopied)} copied`
        }
      />
      <Metric
        label="Metadata cache hits"
        value={hits === null ? "None yet" : formatPercent(hits / 100)}
        aside="In memory; the disk cache arrives in v0.3"
      />
    </MetricStrip>
  );
}
