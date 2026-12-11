import {
  type EmptyStateResource,
  type TableColumnLabel,
  type UnconfiguredFeature,
} from "@/registry/extend-shopify/blocks/empty-state/empty-state-types";

export const PRICE_LISTS: EmptyStateResource = { singular: "price list", plural: "price lists" };

export const LEDGER_SYNC: UnconfiguredFeature = {
  pageHeading: "Ledger sync",
  heading: "Ledger sync isn’t set up yet",
  description: "Connect your ledger and invoices show up here",
  actionLabel: "Set up ledger sync",
};

export const PRICE_LIST_COLUMNS: TableColumnLabel[] = [
  { label: "Name" },
  { label: "Status" },
  { label: "Currency" },
  { label: "Customers", isNumeric: true },
];

const WORST_CASE_RESOURCE: EmptyStateResource = {
  singular: "wholesale price list for distributors in the northern territories",
  plural: "wholesale price lists for distributors in the northern territories",
  description:
    "Wholesale price lists for distributors in the northern territories that you create show up here, together with the customers who buy from each list and the currencies each list sells in",
};

export type EmptyStateScene =
  | { kind: "nothing-yet"; resource: EmptyStateResource }
  | { kind: "setup-needed"; feature: UnconfiguredFeature }
  | { kind: "no-matches"; resource: EmptyStateResource; isSearchOnly: boolean; searchTerm: string; filterLabels: string[] };

export function getEmptyStateScene(state: string): EmptyStateScene {
  if (state === "setup-needed") return { kind: "setup-needed", feature: LEDGER_SYNC };
  if (state === "no-matches") {
    return {
      kind: "no-matches",
      resource: PRICE_LISTS,
      isSearchOnly: false,
      searchTerm: "",
      filterLabels: ["Status: scheduled", "Currency: AUD"],
    };
  }
  if (state === "search-no-matches") {
    return { kind: "no-matches", resource: PRICE_LISTS, isSearchOnly: true, searchTerm: "cotton", filterLabels: [] };
  }
  if (state === "worst-case") return { kind: "nothing-yet", resource: WORST_CASE_RESOURCE };
  return { kind: "nothing-yet", resource: PRICE_LISTS };
}
