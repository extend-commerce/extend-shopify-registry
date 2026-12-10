import { type TableColumn } from "./table-columns";

export type IconType = NonNullable<HTMLElementTagNameMap["s-icon"]["type"]>;

export type Resource = {
  /** What one row is, in lowercase, like "order". It words the actions and the empty state. */
  singular: string;
  /** What the rows are, in lowercase, like "orders". It words the heading, the search and the loading text. */
  plural: string;
  /** One sentence under "Create your first ..." in the empty state. */
  emptyDescription?: string;
  emptyIcon?: IconType;
};

export type ListFilterKind = "status" | "currency";

/** A filter reads the field at `key`. A status filter lists the status column's values. A currency filter lists the codes found in the rows. */
export type ListFilter = { key: string; label: string; kind: ListFilterKind };

export type SortDirection = "asc" | "desc";

/** `key` is the key of the column the option sorts by. */
export type SortOption = { id: string; label: string; key: string; direction: SortDirection };

export type ListPageConfig = {
  resource: Resource;
  columns: TableColumn[];
  /** Search matches the text of these columns. */
  searchKeys: string[];
  filters: ListFilter[];
  sorts: SortOption[];
  /** The id of the sort option rows start in, or an empty string to keep the order the rows come in. */
  defaultSortId: string;
};

/** Bulk actions are the app's. A destructive one asks for confirmation in a modal first. */
export type BulkAction = { id: string; label: string; isDestructive?: boolean };
