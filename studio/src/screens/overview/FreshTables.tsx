import type { TableFreshness } from "../../api/types.gen";
import { ButtonLink } from "../../components/ButtonLink";
import { Card } from "../../components/Card";
import { Tag } from "../../components/Tag";
import { VisuallyHidden } from "../../components/VisuallyHidden";
import { formatClock, formatFull } from "../../components/viz/format";
import styles from "./FreshTables.module.css";
import { formatSpan, freshness } from "./overviewFormat";

/** Each table's current snapshot, when it was committed, and how far behind the latest it is. */
export function FreshTables({ tables }: { readonly tables: readonly TableFreshness[] }) {
  return (
    <Card
      title="Fresh tables"
      subtitle="Lag behind the latest commit"
      padding="flush"
      actions={
        <ButtonLink href="/catalog" variant="quiet" size="small">
          View all
        </ButtonLink>
      }
    >
      {tables.length === 0 ? (
        <p className={styles.none}>
          No tables yet. They appear once Iceblink can read the catalog.
        </p>
      ) : (
        <div className={styles.frame}>
          <table className={styles.table}>
            <caption>
              <VisuallyHidden>Fresh tables</VisuallyHidden>
            </caption>
            <thead className={styles.head}>
              <tr>
                <th scope="col">Table</th>
                <th scope="col">Snapshot</th>
                <th scope="col" className={styles.committed}>
                  Committed
                </th>
                <th scope="col">Lag</th>
              </tr>
            </thead>
            <tbody>
              {tables.map((table) => {
                const [word, tone] = freshness(table.lagSeconds);
                return (
                  <tr key={`${table.namespace}.${table.table}`}>
                    <td className={styles.name}>{`${table.namespace}.${table.table}`}</td>
                    <td className={styles.quiet}>{table.snapshotId}</td>
                    <td className={`${styles.quiet} ${styles.committed}`}>
                      <time dateTime={table.committedAt} title={formatFull(table.committedAt)}>
                        {formatClock(table.committedAt)}
                      </time>
                    </td>
                    <td className={styles.lag}>
                      <Tag tone={tone}>
                        {`${word} `}
                        <span className={styles.span}>{formatSpan(table.lagSeconds)}</span>
                      </Tag>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
