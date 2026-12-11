import { type FieldErrors } from "@/registry/extend-shopify/hooks/use-save-bar-form";

export type AppSettings = {
  businessName: string;
  contactEmail: string;
  phone: string;
  defaultCurrency: string;
  notificationFrequency: string;
  notificationTypes: string[];
};

export type PreferenceLink = {
  heading: string;
  description: string;
  href: string;
  /** Says where the row goes. The row's own text is not enough for a screen reader. */
  accessibilityLabel: string;
};

export const CURRENCY_OPTIONS = [
  { value: "USD", label: "US dollar (USD)" },
  { value: "CAD", label: "Canadian dollar (CAD)" },
  { value: "EUR", label: "Euro (EUR)" },
];

export const FREQUENCY_OPTIONS = [
  { value: "immediately", label: "Immediately" },
  { value: "hourly", label: "Hourly digest" },
  { value: "daily", label: "Daily digest" },
];

export const NOTIFICATION_TYPE_OPTIONS = [
  { value: "price-list-changes", label: "Price list changes" },
  { value: "customer-requests", label: "Customer requests" },
  { value: "expiring-price-lists", label: "Price lists about to expire" },
];

export const DEFAULT_PREFERENCE_LINKS: PreferenceLink[] = [
  {
    heading: "Customer groups",
    description: "Choose which customers see each price list",
    href: "/app/settings/customer-groups",
    accessibilityLabel: "Manage customer groups and the price lists they see",
  },
  {
    heading: "Checkout rules",
    description: "Minimum orders, payment terms, and order limits",
    href: "/app/settings/checkout-rules",
    accessibilityLabel: "Configure minimum orders, payment terms, and order limits",
  },
  {
    heading: "Support",
    description: "Contact support and find help articles",
    href: "/app/settings/support",
    accessibilityLabel: "Contact support and find help articles",
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAppSettings(settings: AppSettings): FieldErrors<AppSettings> {
  const errors: FieldErrors<AppSettings> = {};
  if (settings.businessName.trim() === "") errors.businessName = "Enter a business name";
  if (settings.contactEmail.trim() === "") {
    errors.contactEmail = "Enter a contact email";
  } else if (!EMAIL_PATTERN.test(settings.contactEmail.trim())) {
    errors.contactEmail = "Enter an email address, like name@example.com";
  }
  return errors;
}
