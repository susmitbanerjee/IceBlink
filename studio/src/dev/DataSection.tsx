import { useMemo, useState } from "react";
import { Card } from "../components/Card";
import { CodeBlock } from "../components/CodeBlock";
import { DataTable } from "../components/DataTable";
import { Tree } from "../components/Tree";
import {
  catalogTree,
  orderColumns,
  orderRows,
  overflowingRow,
  weeklyRevenueSql,
} from "../fixtures/gallery";
import styles from "./DataSection.module.css";
import { GallerySection } from "./GallerySection";
import { Specimen } from "./Specimen";

/** The data views: a virtualised table, the catalog tree and read-only SQL. */
export function DataSection() {
  const many = useMemo(() => orderRows(10_000), []);
  const partial = useMemo(() => [overflowingRow, ...orderRows(999)], []);
  const [selected, setSelected] = useState("sales.orders");
  const rowKey = (row: Readonly<Record<string, string | null>>) => row.id ?? "";
  return (
    <GallerySection
      number="05"
      title="Data"
      description="Numbers and IDs are Geist Mono, right-aligned and tabular. Tables say how many rows they hold and never cut silently."
    >
      <Specimen label="Data table · 10,000 rows · selected row · sortable">
        <div className={styles.full}>
          <DataTable
            label="Newest orders"
            columns={orderColumns}
            rows={many}
            rowKey={rowKey}
            height={420}
            selectedKey="90412877304"
          />
        </div>
      </Specimen>
      <Specimen label="Part of the rows · overflowing values">
        <div className={styles.full}>
          <DataTable
            label="Orders, first thousand"
            columns={orderColumns}
            rows={partial}
            rowKey={rowKey}
            totalRows="4120844"
            height={240}
          />
        </div>
      </Specimen>
      <Specimen label="Empty">
        <div className={styles.full}>
          <DataTable
            label="Refunds today"
            columns={orderColumns}
            rows={[]}
            rowKey={rowKey}
            height={240}
          />
        </div>
      </Specimen>
      <div className={styles.split}>
        <Card title="Catalog" padding="flush">
          <div className={styles.pane}>
            <Tree
              label="Catalog"
              nodes={catalogTree}
              selectedId={selected}
              onSelect={setSelected}
              defaultExpanded={["glue", "sales"]}
            />
          </div>
        </Card>
        <Card title="Weekly revenue" subtitle="Read-only SQL" padding="flush">
          <CodeBlock sql={weeklyRevenueSql} />
        </Card>
      </div>
    </GallerySection>
  );
}
