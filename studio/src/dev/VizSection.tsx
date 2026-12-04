import { Card } from "../components/Card";
import { Metric } from "../components/Metric";
import { MetricStrip } from "../components/MetricStrip";
import { ActivityChart } from "../components/viz/ActivityChart";
import { ColumnHistogram } from "../components/viz/ColumnHistogram";
import { FileMap } from "../components/viz/FileMap";
import { ReceiptPanel } from "../components/viz/ReceiptPanel";
import { SnapshotWaterline } from "../components/viz/SnapshotWaterline";
import { Sparkline } from "../components/viz/Sparkline";
import {
  overviewDay,
  overviewHour,
  revenueQuery,
  salesOrders,
  salesOrdersColumns,
  salesOrdersFiles,
  salesOrdersSnapshots,
} from "../fixtures/fixtures.gen";
import { manySnapshots, STORY_NOW } from "../fixtures/viz";
import { FileMapBench } from "./FileMapBench";
import { GallerySection } from "./GallerySection";
import styles from "./VizSection.module.css";
import { VizSpecimen as Viz } from "./VizSpecimen";

const read = revenueQuery.receipt.tables[0]?.fileIndexes ?? [];
const latency = overviewHour.activityByClient.map((bucket) => ({
  time: bucket.start,
  value: bucket.p95Ms,
}));
const dense = manySnapshots(10_000);

function column(name: string) {
  return (
    salesOrdersColumns.columns.find((profile) => profile.name === name) ??
    salesOrdersColumns.columns[0]
  );
}

/** The product's pictures: snapshots, files, receipts, distributions and activity. */
export function VizSection() {
  const amount = column("amount");
  const region = column("region");
  return (
    <GallerySection
      number="07"
      title="Visualisations"
      description="Exact pictures of what a query read, drawn from API data, never computed here. Each has a one-line summary and a table of the same numbers."
    >
      <Viz name="waterline" label="Snapshot waterline · sales.orders, 24 hours">
        <SnapshotWaterline
          snapshots={salesOrdersSnapshots.snapshots}
          pinnedId="8841"
          now={STORY_NOW}
        />
      </Viz>
      <Viz name="waterline-dense" label="10,000 snapshots · 30 days, bucketed">
        <SnapshotWaterline snapshots={dense} pinnedId="99950" now={STORY_NOW} initialRange="30d" />
      </Viz>
      <Viz name="file-map-read" label="File map · read">
        <FileMap files={salesOrdersFiles} mode="read" readIndexes={read} cell="small" />
      </Viz>
      <Viz name="file-map-size" label="File map · size">
        <FileMap files={salesOrdersFiles} mode="size" />
      </Viz>
      <Viz name="receipt-compact" label="Receipt · compact (SQL inspector)">
        <div className={styles.narrow}>
          <ReceiptPanel
            queryId={revenueQuery.query.id}
            receipt={revenueQuery.receipt}
            files={salesOrdersFiles}
          />
        </div>
      </Viz>
      <Viz name="receipt-full" label="Receipt · full (Queries detail)">
        <ReceiptPanel
          queryId={revenueQuery.query.id}
          receipt={revenueQuery.receipt}
          files={salesOrdersFiles}
          size="full"
        />
      </Viz>
      {amount === undefined || region === undefined ? null : (
        <>
          <Viz name="histogram-full" label="Column histogram · numbers and text">
            <div className={styles.cards}>
              <Card title="amount" subtitle="numeric(12,2)" level={3}>
                <ColumnHistogram profile={amount} rows={salesOrders.rows} />
              </Card>
              <Card title="region" subtitle="text" level={3}>
                <ColumnHistogram profile={region} rows={salesOrders.rows} />
              </Card>
            </div>
          </Viz>
          <Viz name="histogram-inline" label="Column histogram · 24px, in result-table headers">
            <div className={styles.headers}>
              {[amount, region].map((profile) => (
                <div key={profile.name} className={styles.header}>
                  <span className={styles.columnName}>{profile.name}</span>
                  <ColumnHistogram profile={profile} rows={salesOrders.rows} size="inline" />
                </div>
              ))}
            </div>
          </Viz>
        </>
      )}
      <Viz name="activity" label="Activity by client · 24 hours">
        <ActivityChart buckets={overviewDay.activityByClient} window="24h" />
      </Viz>
      <Viz name="sparkline" label="Sparkline · p95 latency, alone and in a metric">
        <Sparkline label="p95 latency" points={latency} tone="violet" />
        <MetricStrip label="Latency">
          <Metric
            label="p95 latency"
            value="1.9 s"
            aside="p50 1.1 s"
            chart={<Sparkline label="p95 latency" points={latency} tone="violet" bare />}
          />
        </MetricStrip>
      </Viz>
      <Viz name="file-map-bench" label="FileMap timing · 5,000 cells">
        <FileMapBench />
      </Viz>
    </GallerySection>
  );
}
