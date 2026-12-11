import { type AppSettings } from "@/registry/extend-shopify/blocks/settings-page/app-settings";

const DATA: AppSettings = {
  businessName: "Northwind Supply",
  contactEmail: "orders@example.com",
  phone: "+1 555 0100",
  defaultCurrency: "USD",
  notificationFrequency: "immediately",
  notificationTypes: ["price-list-changes"],
};

const WORST_CASE: AppSettings = {
  businessName:
    "Northwind Supply and Trading Company of the Northern Territories, Wholesale Distribution Division and Regional Partners",
  contactEmail: "accounts.receivable.and.wholesale.orders.department@northern-territories-trading-company.example.com",
  phone: "",
  defaultCurrency: "EUR",
  notificationFrequency: "daily",
  notificationTypes: ["price-list-changes", "customer-requests", "expiring-price-lists"],
};

export type SettingsPageScene = {
  settings: AppSettings | null;
  isLoading: boolean;
  /** The preview makes every save fail, so the save error state can be seen. */
  shouldSaveFail: boolean;
};

export function getSettingsPageScene(state: string): SettingsPageScene {
  if (state === "loading") return { settings: null, isLoading: true, shouldSaveFail: false };
  if (state === "load-error") return { settings: null, isLoading: false, shouldSaveFail: false };
  if (state === "save-error") return { settings: DATA, isLoading: false, shouldSaveFail: true };
  if (state === "worst-case") return { settings: WORST_CASE, isLoading: false, shouldSaveFail: false };
  return { settings: DATA, isLoading: false, shouldSaveFail: false };
}

export function getDataSettings(): AppSettings {
  return DATA;
}
