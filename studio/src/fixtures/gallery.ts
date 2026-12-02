import type { DataColumn } from "../components/DataTable";
import type { DataRow } from "../components/dataTableSort";
import type { TreeNode } from "../components/treeModel";

/** The catalog from the Studio v2 SQL board. */
export const catalogTree: readonly TreeNode[] = [
  {
    id: "glue",
    label: "glue",
    icon: "catalog",
    meta: "ap-south-1",
    children: [
      {
        id: "crm",
        label: "crm",
        icon: "folder",
        meta: "6",
        children: [{ id: "crm.accounts", label: "accounts", icon: "table" }],
      },
      {
        id: "events",
        label: "events",
        icon: "folder",
        meta: "12",
        children: [{ id: "events.clicks", label: "clicks", icon: "table", meta: "21907" }],
      },
      {
        id: "finance",
        label: "finance",
        icon: "folder",
        meta: "7",
        children: [{ id: "finance.ledger", label: "ledger", icon: "table", meta: "1307" }],
      },
      {
        id: "sales",
        label: "sales",
        icon: "folder",
        meta: "3",
        children: [
          { id: "sales.orders", label: "orders", icon: "table", meta: "8841" },
          { id: "sales.refunds", label: "refunds", icon: "table" },
          {
            id: "sales.returns_by_region_and_fulfilment_centre_daily",
            label: "returns_by_region_and_fulfilment_centre_daily",
            icon: "table",
            meta: "77",
          },
        ],
      },
    ],
  },
];

export const orderColumns: readonly DataColumn[] = [
  { key: "id", label: "order_id", mono: true, width: "140px" },
  { key: "tenant", label: "tenant_id", mono: true, width: "110px" },
  { key: "customer", label: "customer_id", mono: true, width: "120px" },
  { key: "region", label: "region", width: "130px" },
  { key: "amount", label: "amount", numeric: true, width: "150px" },
  { key: "created", label: "created_at", mono: true },
];

const REGIONS = ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"] as const;

/** `count` orders, newest first. IDs are bigints and amounts decimals, both as strings. */
export function orderRows(count: number): DataRow[] {
  return Array.from({ length: count }, (_, index) => {
    const seconds = String(59 - (index % 60)).padStart(2, "0");
    return {
      id: String(90412877311n - BigInt(index) * 7n),
      tenant: `m-${String((index * 389) % 2000).padStart(4, "0")}`,
      customer: index % 17 === 7 ? null : `C-${String((index * 7919) % 60000).padStart(5, "0")}`,
      region: REGIONS[index % REGIONS.length] ?? "Pune",
      amount: `${(index * 3137) % 4000}.${String((index * 13) % 100).padStart(2, "0")}`,
      created: `2026-11-18 13:${String(57 - (Math.floor(index / 60) % 58)).padStart(2, "0")}:${seconds}`,
    };
  });
}

/** One row whose values overflow every column. */
export const overflowingRow: DataRow = {
  id: "18446744073709551615",
  tenant: "m-0412-enterprise-europe-west",
  customer: "C-20931",
  region: "Thiruvananthapuram and the rest of southern Kerala",
  amount: "98765432109876543210.99",
  created: "2026-11-18 13:57:52.123456+05:30",
};

export const weeklyRevenueSql = `-- Revenue by region, last seven days
SELECT region,
       count(*)    AS orders,
       sum(amount) AS revenue_inr
  FROM sales.orders
 WHERE created_at >= now() - interval '7 days'
 GROUP BY region ORDER BY revenue_inr DESC
 LIMIT 10;`;
