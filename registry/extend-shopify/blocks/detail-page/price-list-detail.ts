import { type FieldErrors } from "@/registry/extend-shopify/hooks/use-save-bar-form";

export type PriceListStatus = "active" | "draft" | "scheduled";

export const CURRENCY_OPTIONS = [
  { value: "USD", label: "US dollar (USD)" },
  { value: "CAD", label: "Canadian dollar (CAD)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "GBP", label: "British pound (GBP)" },
  { value: "AUD", label: "Australian dollar (AUD)" },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]["value"];

export function isCurrencyCode(value: string): value is CurrencyCode {
  return CURRENCY_OPTIONS.some((option) => option.value === value);
}

export type PriceListFields = {
  name: string;
  description: string;
  currency: CurrencyCode;
  /** Kept as text, because that is what the number field gives back. */
  percentOff: string;
  /** Kept as text. Empty means no minimum. */
  minimumOrder: string;
  isCompareAtPriceHidden: boolean;
};

export type PriceListCustomer = {
  id: string;
  name: string;
  email: string | null;
};

export type PriceListDetail = {
  id: string;
  status: PriceListStatus;
  updatedAt: string | null;
  notes: string;
  fields: PriceListFields;
  customers: PriceListCustomer[];
};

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

export function formatCount(count: number): string {
  return countFormatter.format(count);
}

export function formatCustomerCount(count: number): string {
  return `${formatCount(count)} ${count === 1 ? "customer" : "customers"}`;
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word !== "");
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export function formatEmail(email: string | null): string {
  return email ?? NOT_SET;
}

function isPercent(text: string): boolean {
  const percent = Number(text);
  return text.trim() !== "" && Number.isFinite(percent) && percent >= 0 && percent <= 100;
}

function isAmountOrEmpty(text: string): boolean {
  if (text.trim() === "") return true;
  const amount = Number(text);
  return Number.isFinite(amount) && amount >= 0;
}

export function validatePriceListFields(fields: PriceListFields): FieldErrors<PriceListFields> {
  const errors: FieldErrors<PriceListFields> = {};
  if (fields.name.trim() === "") errors.name = "Enter a price list name";
  if (!isPercent(fields.percentOff)) errors.percentOff = "Enter a percent from 0 to 100";
  if (!isAmountOrEmpty(fields.minimumOrder)) errors.minimumOrder = "Enter an amount of 0 or more";
  return errors;
}

export function describeAdjustment(percentOff: string): string {
  return isPercent(percentOff) ? `${Number(percentOff)}% off standard prices` : NOT_SET;
}
