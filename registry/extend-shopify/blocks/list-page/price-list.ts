import { type BulkAction, type ListPageConfig } from "./list-page-types";

// The sample resource of this template. Replace the type, the config and the bulk actions with your resource's.
export type PriceListStatus = "active" | "draft" | "scheduled";

export type PriceList = {
  id: string;
  name: string;
  status: PriceListStatus;
  customers: number | null;
  currency: string | null;
  updatedAt: string | null;
};

export const PRICE_LIST_CONFIG: ListPageConfig = {
  resource: {
    singular: "price list",
    plural: "price lists",
    emptyDescription:
      "Price lists set the prices a group of customers pays. Create one, then add the customers who should see it.",
    emptyIcon: "price-list",
  },
  columns: [
    { key: "name", label: "Name", format: "text" },
    {
      key: "status",
      label: "Status",
      format: "status",
      statusTones: { active: "success", draft: "neutral", scheduled: "info" },
    },
    { key: "customers", label: "Customers", format: "number" },
    { key: "currency", label: "Currency", format: "text" },
    { key: "updatedAt", label: "Last updated", format: "date" },
  ],
  searchKeys: ["name"],
  filters: [
    { key: "status", label: "Status", kind: "status" },
    { key: "currency", label: "Currency", kind: "currency" },
  ],
  sorts: [
    { id: "updated-desc", label: "Recently updated", key: "updatedAt", direction: "desc" },
    { id: "name-asc", label: "Name, A–Z", key: "name", direction: "asc" },
    { id: "name-desc", label: "Name, Z–A", key: "name", direction: "desc" },
    { id: "customers-desc", label: "Most customers", key: "customers", direction: "desc" },
  ],
  defaultSortId: "updated-desc",
};

export const PRICE_LIST_BULK_ACTIONS: BulkAction[] = [
  { id: "activate", label: "Activate" },
  { id: "set-as-draft", label: "Set as draft" },
  { id: "delete", label: "Delete", isDestructive: true },
];
