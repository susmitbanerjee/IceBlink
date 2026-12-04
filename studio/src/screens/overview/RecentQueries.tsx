import type { ReactNode } from "react";
import { Link } from "wouter";
import type { QuerySummary } from "../../api/types.gen";
import { ButtonLink } from "../../components/ButtonLink";
import { Card } from "../../components/Card";
import { QueryStatusTag } from "../../components/QueryStatusTag";
import { formatClock, formatFull } from "../../components/viz/format";
import { querySentence } from "./overviewFormat";
import styles from "./RecentQueries.module.css";

interface RecentQueriesProps {
  readonly queries: readonly QuerySummary[];
  /** Shown instead of the list when there are no queries. */
  readonly empty: ReactNode;
}

/** The newest queries, each a link to its detail on the Queries screen. */
export function RecentQueries({ queries, empty }: RecentQueriesProps) {
  return (
    <Card
      title="Recent queries"
      padding="flush"
      actions={
        <ButtonLink href="/queries" variant="quiet" size="small">
          Open log
        </ButtonLink>
      }
    >
      {queries.length === 0 ? (
        empty
      ) : (
        <ul className={styles.list}>
          {queries.map((query) => (
            <li key={query.id}>
              <Link
                href={`/queries?${new URLSearchParams({ query: query.id })}`}
                className={styles.row}
              >
                <time
                  className={styles.time}
                  dateTime={query.startedAt}
                  title={formatFull(query.startedAt)}
                >
                  {formatClock(query.startedAt)}
                </time>{" "}
                <span className={styles.status}>
                  <QueryStatusTag status={query.status} />
                </span>{" "}
                <span className={styles.text}>{querySentence(query)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
