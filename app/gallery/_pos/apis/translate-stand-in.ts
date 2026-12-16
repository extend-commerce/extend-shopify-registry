import type { I18n } from "@shopify/ui-extensions";

import type { TranslationTree } from "./stand-in-settings";

const VARIABLE_PATTERN = /\{\{\s*(\w+)\s*\}\}/g;
const PREVIEW_LOCALE = "en-US";

function findEntry(translations: TranslationTree, key: string): string | TranslationTree {
  const entry = translations[key];
  if (entry === undefined) throw new Error(`The locale file has no translation for "${key}".`);
  return entry;
}

function pickPluralForm(forms: TranslationTree, key: string, count: unknown): string {
  if (typeof count !== "number") throw new Error(`"${key}" has plural forms, so translate() needs a numeric count option.`);
  // Shopify's page lists `zero` among the keys. English plural rules never select it, so an exact zero is tried first.
  const category = count === 0 && "zero" in forms ? "zero" : new Intl.PluralRules(PREVIEW_LOCALE).select(count);
  const form = forms[category];
  if (typeof form !== "string") throw new Error(`"${key}" has no "${category}" form for a count of ${count}.`);
  return form;
}

function fillVariables(template: string, key: string, options: Record<string, unknown>): string {
  return template.replace(VARIABLE_PATTERN, (_match, name: string) => {
    const replacement = options[name];
    if (typeof replacement !== "string" && typeof replacement !== "number") throw new Error(`"${key}" needs a value for {{${name}}}.`);
    return String(replacement);
  });
}

/** `shopify.i18n`. The package types `translate` with a conditional return that a plain implementation cannot satisfy, so its own type is restated. */
export type PreviewI18n = Pick<I18n, "formatNumber" | "formatCurrency" | "formatDate"> & {
  translate(key: string, options?: Record<string, unknown>): string;
};

/** `shopify.i18n`, reading the template's own `locales/en.default.json`. Dates, numbers and currency use the browser's `Intl` in en-US. */
export function createI18nStandIn(translations: TranslationTree): PreviewI18n {
  const translate: PreviewI18n["translate"] = (key, options = {}) => {
    const entry = findEntry(translations, key);
    const template = typeof entry === "string" ? entry : pickPluralForm(entry, key, options.count);
    return fillVariables(template, key, options);
  };

  return {
    formatNumber: (value, options) => new Intl.NumberFormat(PREVIEW_LOCALE, options).format(value),
    formatCurrency: (value, options) => new Intl.NumberFormat(PREVIEW_LOCALE, { style: "currency", currency: "USD", ...options }).format(value),
    formatDate: (date, options) => new Intl.DateTimeFormat(PREVIEW_LOCALE, options).format(date),
    translate,
  };
}
