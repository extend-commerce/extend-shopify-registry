import { CHECKOUT_PRODUCT_OFFER_SCENARIO } from "./checkout-product-offer-scenario";
import { CHECKOUT_THANK_YOU_SURVEY_SCENARIO } from "./checkout-thank-you-survey-scenario";
import { CHECKOUT_BANNER_SCENARIO } from "./checkout-banner-scenario";
import { CHECKOUT_METAFIELD_FIELD_SCENARIO } from "./checkout-metafield-field-scenario";
import { CHECKOUT_ORDER_NOTE_SCENARIO } from "./checkout-order-note-scenario";
import { ACCOUNT_ORDER_ACTION_SCENARIO } from "./account-order-action-scenario";
import { ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO } from "./account-order-status-block-scenario";
import { ACCOUNT_PROFILE_BLOCK_SCENARIO } from "./account-profile-block-scenario";
import { ACCOUNT_LIST_PAGE_SCENARIO } from "./account-list-page-scenario";
import { ACCOUNT_ORDER_FORM_PAGE_SCENARIO } from "./account-order-form-page-scenario";
import type { ExtensionScenario } from "./extension-scenario";

/**
 * The scenario of each registered checkout and customer account template, by template name. A template adds its
 * scenario file here and its folder under `registry/extend-shopify/<surface>/<name>/`. The scenario's name is the
 * template name, and the bundled target files are served from `/gallery-<surface>/<name>/`.
 */
const TEMPLATE_SCENARIOS: readonly ExtensionScenario[] = [
  CHECKOUT_BANNER_SCENARIO,
  CHECKOUT_ORDER_NOTE_SCENARIO,
  CHECKOUT_METAFIELD_FIELD_SCENARIO,
  CHECKOUT_PRODUCT_OFFER_SCENARIO,
  CHECKOUT_THANK_YOU_SURVEY_SCENARIO,
  ACCOUNT_ORDER_STATUS_BLOCK_SCENARIO,
  ACCOUNT_ORDER_ACTION_SCENARIO,
  ACCOUNT_PROFILE_BLOCK_SCENARIO,
  ACCOUNT_LIST_PAGE_SCENARIO,
  ACCOUNT_ORDER_FORM_PAGE_SCENARIO,
];

/**
 * Finds the scenario of a checkout or customer account preview by template name. The throwaway test extensions
 * answer outside a production build only, so they never show on the live site.
 */
export async function findExtensionScenario(name: string): Promise<ExtensionScenario | null> {
  const templateScenario = TEMPLATE_SCENARIOS.find((scenario) => scenario.name === name);
  if (templateScenario) return templateScenario;
  if (process.env.NODE_ENV !== "production") {
    const { EXTENSION_FIXTURE_SCENARIOS } = await import("@/tests/fixtures/extension-scenarios");
    return EXTENSION_FIXTURE_SCENARIOS.find((scenario) => scenario.name === name) ?? null;
  }
  return null;
}
