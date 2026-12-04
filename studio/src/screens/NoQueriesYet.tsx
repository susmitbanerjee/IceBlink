import { useConnect } from "../api/useConnect";
import { EmptyState } from "../components/EmptyState";
import styles from "./NoQueriesYet.module.css";

interface NoQueriesYetProps {
  /** Such as "No queries yet", or "No queries in the last hour". */
  readonly title?: string;
}

/** The empty query list: where queries come from, and the psql command from GET /connect. */
export function NoQueriesYet({ title = "No queries yet" }: NoQueriesYetProps) {
  const connect = useConnect();
  const psql =
    connect.status === "ready"
      ? connect.data.clients.find((client) => client.client === "psql")?.snippet
      : undefined;
  return (
    <EmptyState title={title}>
      <p>Connect with psql to run one.</p>
      {psql === undefined ? null : <code className={styles.command}>{psql}</code>}
    </EmptyState>
  );
}
