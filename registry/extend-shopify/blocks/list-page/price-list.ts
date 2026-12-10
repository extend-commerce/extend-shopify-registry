export type PriceListStatus = "active" | "draft" | "scheduled";

export type PriceList = {
  id: string;
  name: string;
  status: PriceListStatus;
  customers: number | null;
  currency: string | null;
  updatedAt: string | null;
};

export const STATUSES: readonly PriceListStatus[] = ["active", "draft", "scheduled"];

export const STATUS_LABELS: Record<PriceListStatus, string> = {
  active: "Active",
  draft: "Draft",
  scheduled: "Scheduled",
};

export const STATUS_TONES: Record<PriceListStatus, "success" | "neutral" | "info"> = {
  active: "success",
  draft: "neutral",
  scheduled: "info",
};

const NOT_SET = "Not set";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const countFormatter = new Intl.NumberFormat("en-US");

export function formatDate(isoDate: string | null): string {
  return isoDate ? dateFormatter.format(new Date(isoDate)) : NOT_SET;
}

export function formatCount(count: number | null): string {
  return count === null ? NOT_SET : countFormatter.format(count);
}

export function formatCurrency(currency: string | null): string {
  return currency ?? NOT_SET;
}

export function isStatus(value: string): value is PriceListStatus {
  return STATUSES.some((status) => status === value);
}
