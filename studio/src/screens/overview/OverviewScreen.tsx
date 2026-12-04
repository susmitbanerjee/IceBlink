import type { InstanceSummary } from "../../api/types.gen";
import { type OverviewState, useOverview } from "../../api/useOverview";
import { useDocumentTitle } from "../../app/useDocumentTitle";
import { ButtonLink } from "../../components/ButtonLink";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { PageHeader } from "../../components/PageHeader";
import { Skeleton } from "../../components/Skeleton";
import { ActivityChart } from "../../components/viz/ActivityChart";
import { NoQueriesYet } from "../NoQueriesYet";
import { FreshTables } from "./FreshTables";
import { OverviewMetricStrip } from "./OverviewMetricStrip";
import styles from "./OverviewScreen.module.css";
import { formatSpan } from "./overviewFormat";
import { RecentQueries } from "./RecentQueries";
import { UpdatedAgo } from "./UpdatedAgo";

/** Which Iceblink this is: `acme-prod on ib-01 · read-only · AWS Glue in ap-south-1 · up 7 min`. */
function instanceText(instance: InstanceSummary): string {
  const region = instance.region === null ? "" : ` in ${instance.region}`;
  return `${instance.name} on ${instance.host} · read-only · ${instance.catalog}${region} · up ${formatSpan(instance.uptimeSeconds)}`;
}

/**
 * The instance at a glance: the last 24 hours' numbers, activity by client, how fresh each table
 * is and the newest queries. Refreshes every 10 s while the tab is visible.
 */
export function OverviewScreen() {
  useDocumentTitle("Overview");
  const state = useOverview();
  return (
    <>
      <PageHeader
        title="Overview"
        lead={
          state.status === "ready" ? (
            <>
              {`${instanceText(state.overview.instance)} · `}
              <UpdatedAgo at={state.updatedAt} refresh={state.refresh} />
            </>
          ) : undefined
        }
        actions={
          <>
            <ButtonLink href="/connect" icon="connect">
              Connect a client
            </ButtonLink>
            <ButtonLink href="/sql" variant="primary" icon="plus">
              New query
            </ButtonLink>
          </>
        }
      />
      <div className={styles.body}>
        <OverviewBody state={state} />
      </div>
    </>
  );
}

function OverviewBody({ state }: { readonly state: OverviewState }) {
  switch (state.status) {
    case "loading":
      return (
        <>
          <Skeleton label="Loading the overview" shape="block" />
          <div className={styles.row}>
            <Skeleton label="Loading activity by client" shape="block" />
            <Skeleton label="Loading fresh tables" lines={5} />
          </div>
        </>
      );
    case "error":
      return (
        <ErrorState
          title="Studio couldn't load the overview"
          detail={state.detail}
          onRetry={state.retry}
        />
      );
    case "ready": {
      const { overview } = state;
      return (
        <>
          <OverviewMetricStrip metrics={overview.metrics} activity={overview.activityByClient} />
          <div className={styles.row}>
            <Card
              title="Queries by client"
              subtitle="Last 24 hours, by hour · the same policy for every client"
            >
              <ActivityChart buckets={overview.activityByClient} window={overview.window} />
            </Card>
            <FreshTables tables={overview.freshTables} />
          </div>
          <RecentQueries queries={overview.recentQueries} empty={<NoQueriesYet />} />
        </>
      );
    }
  }
}
