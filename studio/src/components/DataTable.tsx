import { type ReactNode, useMemo, useState } from "react";
import { classNames } from "./classNames";
import styles from "./DataTable.module.css";
import { type DataRow, type SortOrder, sortRows } from "./dataTableSort";
import { Icon } from "./Icon";
import { VisuallyHidden } from "./VisuallyHidden";

/** One column: its key in each row, its heading, and how its values read. */
export interface DataColumn {
  readonly key: string;
  readonly label: string;
  /** Decimal strings: right-aligned, tabular, sorted exactly as numbers. */
  readonly numeric?: boolean;
  /** Mono for IDs, timestamps and code. Numeric columns are always mono. */
  readonly mono?: boolean;
  /** A CSS width, such as "140px". */
  readonly width?: string;
  /** Draws the cell from its row, such as a tag or a `stretchedLink`; the value still sorts. */
  readonly render?: (row: DataRow) => ReactNode;
}

interface DataTableProps {
  /** What the rows are, such as "Newest orders". The table's caption. */
  readonly label: string;
  readonly columns: readonly DataColumn[];
  readonly rows: readonly DataRow[];
  /** Each row's stable key, such as its ID. */
  readonly rowKey: (row: DataRow) => string;
  /** How many rows exist when `rows` is only the first part, as a decimal string. */
  readonly totalRows?: string;
  /** The scrolling area's height in pixels. */
  readonly height: number;
  readonly selectedKey?: string;
  /** Shown in the body when there are no rows. */
  readonly emptyText?: string;
}

/** Must match --size-row in tokens.css; DataTable.test.tsx checks it does. */
export const ROW_HEIGHT = 46;
const OVERSCAN = 6;
const format = new Intl.NumberFormat();

/**
 * Rows of query results or table data. Virtualised: only the rows in view (and a few either
 * side) are in the page. Sticky mono header, sortable by its buttons, and a visible row count.
 */
export function DataTable(props: DataTableProps) {
  const { label, columns, rows, rowKey, totalRows, height, selectedKey } = props;
  const emptyText = props.emptyText ?? "No rows.";
  const [order, setOrder] = useState<SortOrder>();
  const [scrollTop, setScrollTop] = useState(0);
  const numeric = columns.find((column) => column.key === order?.key)?.numeric === true;
  const sorted = useMemo(() => sortRows(rows, order, numeric), [rows, order, numeric]);
  const first = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const last = Math.min(sorted.length, first + Math.ceil(height / ROW_HEIGHT) + 2 * OVERSCAN);

  const sortBy = (key: string) =>
    setOrder((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "ascending" ? "descending" : "ascending",
    }));

  return (
    <div className={styles.frame}>
      <p className={styles.count} role="status">
        {countText(rows.length, totalRows)}
      </p>
      <div
        className={styles.scroller}
        style={{ maxBlockSize: height }}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <table className={styles.table} aria-rowcount={sorted.length + 1}>
          <caption>
            <VisuallyHidden>{label}</VisuallyHidden>
          </caption>
          <colgroup>
            {columns.map((column) => (
              <col
                key={column.key}
                style={column.width === undefined ? undefined : { width: column.width }}
              />
            ))}
          </colgroup>
          <thead>
            <tr aria-rowindex={1}>
              {columns.map((column) => (
                <HeaderCell key={column.key} column={column} order={order} onSort={sortBy} />
              ))}
            </tr>
          </thead>
          <tbody>
            <Spacer height={first * ROW_HEIGHT} columns={columns.length} />
            {sorted.slice(first, last).map((row, offset) => {
              const key = rowKey(row);
              const selected = key === selectedKey;
              return (
                <tr
                  key={key}
                  aria-rowindex={first + offset + 2}
                  className={classNames(selected && styles.selected)}
                >
                  {columns.map((column, index) => (
                    <Cell
                      key={column.key}
                      column={column}
                      row={row}
                      selected={selected && index === 0}
                    />
                  ))}
                </tr>
              );
            })}
            <Spacer height={(sorted.length - last) * ROW_HEIGHT} columns={columns.length} />
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={styles.empty}>
                  {emptyText}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HeaderCell(props: {
  readonly column: DataColumn;
  readonly order: SortOrder | undefined;
  readonly onSort: (key: string) => void;
}) {
  const { column, order, onSort } = props;
  const direction = order?.key === column.key ? order.direction : undefined;
  return (
    <th
      scope="col"
      aria-sort={direction ?? "none"}
      className={classNames(column.numeric === true && styles.end)}
    >
      <button type="button" className={styles.sort} onClick={() => onSort(column.key)}>
        {column.label}
        <span className={classNames(styles.arrow, direction !== undefined && styles.active)}>
          <Icon name={direction === "descending" ? "sort-down" : "sort-up"} size="small" />
        </span>
      </button>
    </th>
  );
}

function Cell(props: {
  readonly column: DataColumn;
  readonly row: DataRow;
  readonly selected: boolean;
}) {
  const { column, row, selected } = props;
  const value = row[column.key] ?? null;
  const plain = column.render === undefined;
  const className = classNames(
    (column.numeric === true || column.mono === true) && styles.mono,
    column.numeric === true && styles.end,
    value === null && plain && styles.null,
  );
  return (
    <td className={className} title={plain ? (value ?? undefined) : undefined}>
      {selected ? <VisuallyHidden>Selected: </VisuallyHidden> : null}
      {column.render === undefined ? (value ?? "null") : column.render(row)}
    </td>
  );
}

/** For a link in a cell: it covers its whole row, so a click anywhere on the row follows it. */
export const stretchedLink = styles.stretched;

function Spacer({ height, columns }: { readonly height: number; readonly columns: number }) {
  if (height <= 0) return null;
  return (
    // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: a tr isn't interactive; presentation keeps this spacer out of the rows screen readers count.
    <tr role="presentation" className={styles.spacer}>
      <td colSpan={columns} style={{ blockSize: height }} />
    </tr>
  );
}

/** "4,120 rows", or "Showing 1,000 of 4,120,844 rows" when only some arrived. */
export function countText(shown: number, total: string | undefined): string {
  const rows = (count: number | string) => (String(count) === "1" ? "row" : "rows");
  if (total === undefined || total === String(shown)) {
    return `${format.format(shown)} ${rows(shown)}`;
  }
  // Intl formats a decimal string exactly; it never becomes a JavaScript number.
  const formatted = format.format(total as `${number}`);
  return `Showing ${format.format(shown)} of ${formatted} ${rows(total)}`;
}
