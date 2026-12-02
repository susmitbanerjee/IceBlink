import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Dot } from "../components/Dot";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { Progress } from "../components/Progress";
import { Skeleton } from "../components/Skeleton";
import { Tag, type TagTone } from "../components/Tag";
import { Toast } from "../components/Toast";
import { GallerySection } from "./GallerySection";
import { Specimen } from "./Specimen";
import { SpecimenRow } from "./SpecimenRow";
import styles from "./StatusSection.module.css";

const TAGS: readonly (readonly [TagTone, string])[] = [
  ["ok", "Pass"],
  ["warn", "Layout"],
  ["err", "Timeout"],
  ["accent", "Snapshot"],
  ["violet", "Compaction"],
  ["neutral", "Studio"],
];

/** Tags, dots and bars, and the loading, empty and error states every view designs. */
export function StatusSection() {
  return (
    <GallerySection
      number="03"
      title="Status"
      description="Colour never carries meaning alone: every tag, dot and state has words. Views load with skeletons, never spinners."
    >
      <SpecimenRow>
        <Specimen label="Tag">
          {TAGS.map(([tone, text]) => (
            <Tag key={tone} tone={tone}>
              {text}
            </Tag>
          ))}
        </Specimen>
        <Specimen label="Long text">
          <span className={styles.narrow}>
            <Tag tone="warn">312 small files in the last 30 days of partitions</Tag>
          </span>
        </Specimen>
      </SpecimenRow>
      <SpecimenRow>
        <Specimen label="Dot">
          <Dot tone="ok">Healthy</Dot>
          <Dot tone="warn">Lagging</Dot>
          <Dot tone="err">Unreachable</Dot>
          <Dot tone="accent">Snapshot</Dot>
          <Dot tone="violet">Agent</Dot>
          <Dot tone="neutral">Idle</Dot>
        </Specimen>
        <Specimen label="Progress">
          <span className={styles.bars}>
            <Progress label="Freshness of sales.orders" value={70} tone="ok" />
            <Progress label="Share of reads from sales.orders" value={27} />
            <Progress label="Empty" value={0} />
            <Progress label="Full" value={100} />
          </span>
        </Specimen>
      </SpecimenRow>
      <div className={styles.states}>
        <Card title="Busiest tables" subtitle="Loading">
          <Skeleton label="Loading the busiest tables" lines={4} />
        </Card>
        <Card title="Queries by client" subtitle="Loading a chart">
          <Skeleton label="Loading the chart" shape="block" />
        </Card>
        <Card title="Recent activity" subtitle="Empty" padding="flush">
          <EmptyState
            title="No queries yet"
            action={
              <Button size="small" icon="connect">
                Connect a client
              </Button>
            }
          >
            <p>Queries from psql, BI tools and agents appear here as they run.</p>
          </EmptyState>
        </Card>
        <Card title="Catalog" subtitle="Error">
          <ErrorState
            title="Studio couldn't load the catalog"
            detail="AWS Glue answered 503 Service Unavailable. Check that iceblink can reach glue.ap-south-1.amazonaws.com, then try again."
            onRetry={() => {}}
          />
        </Card>
      </div>
      <SpecimenRow>
        <Specimen label="Toast">
          <div className={styles.toasts}>
            <Toast
              placement="inline"
              onDismiss={() => {}}
              messages={[
                { id: "1", text: "Copied sales.orders" },
                {
                  id: "2",
                  text: "Saved Weekly revenue to _iceblink/notebooks/sales/weekly-revenue-by-region-and-fulfilment-centre.json",
                },
              ]}
            />
          </div>
        </Specimen>
      </SpecimenRow>
    </GallerySection>
  );
}
