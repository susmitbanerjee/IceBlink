import { useState } from "react";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { KeyValue } from "../components/KeyValue";
import { Metric } from "../components/Metric";
import { MetricStrip } from "../components/MetricStrip";
import { PageHeader } from "../components/PageHeader";
import { Tabs } from "../components/Tabs";
import { Tag } from "../components/Tag";
import { cssVar } from "../tokens/tokens";
import { GallerySection } from "./GallerySection";
import styles from "./LayoutSection.module.css";
import { Specimen } from "./Specimen";

const QUERIES =
  "0,40 10,36 19,36 29,33 38,31 48,35 57,34 67,26 77,29 86,28 96,20 105,23 115,19 124,21 134,18 144,20 153,15 163,12 172,13 182,10 191,9 201,13 210,6 220,6";

const PROPERTIES = [
  { key: "Catalog", value: "AWS Glue · ap-south-1" },
  { key: "Partitioned by", value: "day(created_at)", mono: true },
  { key: "Sorted by", value: "none" },
  { key: "Last commit", value: "13:58:44 · spark-etl" },
  {
    key: "Location",
    value: "s3://acme-lake/sales/orders/data/created_at_day=2026-11-18/part-00042.parquet",
    mono: true,
  },
];

/** Page headers, cards, metrics, properties and tabs: the frame of every screen. */
export function LayoutSection() {
  const [tab, setTab] = useState("overview");
  const sparkline = (
    <svg
      className={styles.sparkline}
      viewBox="0 0 220 44"
      preserveAspectRatio="none"
      role="img"
      aria-label="Queries per hour today, rising towards now"
    >
      <polyline
        points={QUERIES}
        fill="none"
        stroke={cssVar("--color-chart-psql")}
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
  return (
    <GallerySection
      number="04"
      title="Layout"
      description="Page headers sit on a 16px dot grid; below is plain paper and white cards. Metrics share one strip."
    >
      <div className={styles.page}>
        <PageHeader
          title="orders"
          breadcrumbs={["Catalog", "glue", "sales"]}
          lead="s3://acme-lake/sales/orders"
          actions={
            <>
              <Button icon="table">Copy name</Button>
              <Button variant="primary" icon="sql">
                Query
              </Button>
            </>
          }
        />
      </div>
      <Specimen label="Long title">
        <div className={styles.page}>
          <PageHeader
            title="returns_by_region_and_fulfilment_centre_daily_snapshot_history"
            lead="acme-prod on ib-01 · read-only"
          />
        </div>
      </Specimen>
      <MetricStrip label="Today">
        <Metric
          label="Queries today"
          value="8,634"
          aside={<Tag tone="ok">+12%</Tag>}
          chart={sparkline}
        />
        <Metric label="p95 latency" value="1.9 s" aside="p50 1.1 s" />
        <Metric label="Freshness lag" value="7 s" tone="ok" aside="42 of 42 current" />
        <Metric label="Rows · overflowing" value="18,446,744,073,709,551,615" />
      </MetricStrip>
      <div className={styles.cards}>
        <Card
          title="Properties"
          actions={
            <Button variant="quiet" size="small">
              View all
            </Button>
          }
        >
          <KeyValue items={PROPERTIES} />
        </Card>
        <Card
          title="Busiest tables with a title long enough to wrap onto a second line"
          subtitle="Lag behind the latest commit, for every table this principal can read"
        >
          <p className={styles.note}>Card body.</p>
        </Card>
      </div>
      <Tabs
        label="Table views"
        selected={tab}
        onSelect={setTab}
        tabs={[
          {
            id: "overview",
            label: "Overview",
            panel: <p className={styles.note}>Snapshots, file layout and properties.</p>,
          },
          {
            id: "columns",
            label: "Columns",
            count: "7",
            panel: <p className={styles.note}>Seven columns.</p>,
          },
          { id: "data", label: "Data", panel: <p className={styles.note}>The newest rows.</p> },
          {
            id: "access",
            label: "Access",
            count: "5",
            panel: <p className={styles.note}>Who can read this table.</p>,
          },
        ]}
      />
    </GallerySection>
  );
}
