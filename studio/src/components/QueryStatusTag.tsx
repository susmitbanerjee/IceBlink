import type { QueryStatus } from "../api/types.gen";
import { STATUS_LABELS } from "./queryLabels";
import { Tag } from "./Tag";

/** How a query ended, or that it is running, as a tag whose text says it. */
export function QueryStatusTag({ status }: { readonly status: QueryStatus }) {
  const [label, tone] = STATUS_LABELS[status];
  return <Tag tone={tone}>{label}</Tag>;
}
