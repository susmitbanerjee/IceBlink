import { useEffect, useState } from "react";
import type { QueryDetail } from "../../api/types.gen";
import { useQueryDetail } from "../../api/useQueryDetail";
import { Button } from "../../components/Button";
import { CodeBlock } from "../../components/CodeBlock";
import { classNames } from "../../components/classNames";
import { ErrorState } from "../../components/ErrorState";
import { QueryStatusTag } from "../../components/QueryStatusTag";
import { CLIENT_LABELS } from "../../components/queryLabels";
import { Skeleton } from "../../components/Skeleton";
import { formatClock } from "../../components/viz/format";
import { ReceiptPanel } from "../../components/viz/ReceiptPanel";
import styles from "./QueryDetailPanel.module.css";

/** The panel's heading, which takes focus when a row opens it. */
export const DETAIL_HEADING_ID = "query-detail-heading";

type Copied = "nothing" | "sql" | "failed";
const COPIED: Readonly<Record<Copied, string>> = {
  nothing: "",
  sql: "Copied the SQL",
  failed: "Couldn't reach the clipboard. Select the SQL and copy it instead.",
};

interface QueryDetailPanelProps {
  readonly id: string;
  readonly onClose: () => void;
}

/**
 * One query beside the list: who ran it and from where, why it failed if it did, its SQL, and
 * its full receipt with a file map of what it read. Escape or the close button closes it.
 */
export function QueryDetailPanel({ id, onClose }: QueryDetailPanelProps) {
  const state = useQueryDetail(id);
  const query = state.status === "ready" ? state.data.detail : undefined;
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, select");
      if (event.key === "Escape" && !event.defaultPrevented && !typing) {
        onClose();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <aside className={styles.panel} aria-labelledby={DETAIL_HEADING_ID}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h2 id={DETAIL_HEADING_ID} className={styles.title} tabIndex={-1}>
            {query === undefined ? "Query" : `Query at ${formatClock(query.query.startedAt)}`}
          </h2>
          {query === undefined ? null : <p className={styles.subtitle}>{whoText(query)}</p>}
        </div>
        <div className={styles.actions}>
          {query === undefined ? null : <QueryStatusTag status={query.query.status} />}
          <Button variant="quiet" size="small" icon="close" aria-label="Close" onClick={onClose} />
        </div>
      </div>
      <div className={styles.body}>
        {state.status === "loading" ? <Skeleton label="Loading the query" lines={6} /> : null}
        {state.status === "error" ? (
          <ErrorState
            title="Studio couldn't open this query"
            detail={state.detail}
            onRetry={state.retry}
          />
        ) : null}
        {state.status === "ready" ? (
          <DetailBody detail={state.data.detail} files={state.data.files} />
        ) : null}
      </div>
    </aside>
  );
}

/** `bi-reader via BI tool · Metabase`: the principal, the client and its application name. */
function whoText(detail: QueryDetail): string {
  const app = detail.applicationName === null ? "" : ` · ${detail.applicationName}`;
  return `${detail.query.principal} via ${CLIENT_LABELS[detail.query.client]}${app}`;
}

function DetailBody(props: {
  readonly detail: QueryDetail;
  readonly files: Parameters<typeof ReceiptPanel>[0]["files"];
}) {
  const { detail, files } = props;
  const [copied, setCopied] = useState<Copied>("nothing");
  const { error } = detail;
  return (
    <>
      {error === null ? null : (
        <div className={classNames(styles.note, detail.query.status === "refused" && styles.warn)}>
          <p className={styles.message}>{error.message}</p>
          <p className={styles.sqlstate}>{`SQLSTATE ${error.sqlstate}`}</p>
        </div>
      )}
      <CodeBlock sql={detail.sql} lineNumbers={false} />
      <ReceiptPanel
        queryId={detail.query.id}
        receipt={detail.receipt}
        size="full"
        {...(files === undefined ? {} : { files })}
      />
      <div className={styles.copy}>
        <Button
          size="small"
          icon="copy"
          onClick={() =>
            navigator.clipboard.writeText(detail.sql).then(
              () => setCopied("sql"),
              () => setCopied("failed"),
            )
          }
        >
          Copy SQL
        </Button>
        <span className={styles.status} role="status">
          {COPIED[copied]}
        </span>
      </div>
    </>
  );
}
