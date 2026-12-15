import translations from "@/registry/extend-shopify/checkout/checkout-thank-you-survey/locales/en.default.json";

import type { ExtensionScenario } from "./extension-scenario";
import { ALL_INSTRUCTIONS_ALLOWED, SAMPLE_LINES, createStandInSettings } from "./sample-stand-in-settings";

const ORDER_ID = "gid://shopify/Order/5001";
const SURVEY_ROUTE = "POST https://app.example.com/api/survey";
const SLOW_ANSWER_MS = 1_500;
const LATE_ANSWER_MS = 11_000;

// The thank-you page has the checkout reads and no writes, so every cart instruction says no.
const NO_CART_CHANGES = {
  ...ALL_INSTRUCTIONS_ALLOWED,
  attributes: { canUpdateAttributes: false },
  lines: { canAddCartLine: false, canRemoveCartLine: false, canUpdateCartLine: false },
  metafields: { canSetCartMetafields: false, canDeleteCartMetafield: false },
  notes: { canUpdateNote: false },
};

// The longest wording a translator could ship, so the gallery shows how the block wraps.
const LONG_TRANSLATIONS = {
  ...translations,
  heading: "Tell us how checking out went for you and your order",
  question: "How easy or how hard was it to find what you needed and to place your order today?",
  choice_neutral: "Neither easy nor hard, it took a few tries to get through every step",
  comment_label: "Is there anything at all that we could do better the next time you shop with us? (optional)",
  send: "Send my feedback to the team",
};

export const CHECKOUT_THANK_YOU_SURVEY_SCENARIO: ExtensionScenario = {
  name: "checkout-thank-you-survey",
  targets: [{ target: "purchase.thank-you.block.render", module: "Survey" }],
  base: createStandInSettings({
    kind: "thank-you",
    translations,
    capabilities: ["network_access"],
    lines: SAMPLE_LINES,
    instructions: NO_CART_CHANGES,
    orderConfirmation: { order: { id: ORDER_ID }, number: "1042", isFirstOrder: true },
  }),
  graphql: {},
  appServer: { [SURVEY_ROUTE]: { body: { saved: true } } },
  states: [
    { key: "form", label: "Survey", overrides: {} },
    { key: "sending", label: "Sending", overrides: { appServer: { [SURVEY_ROUTE]: { body: { saved: true }, delayMs: SLOW_ANSWER_MS } } } },
    { key: "server-error", label: "Server says no", overrides: { appServer: { [SURVEY_ROUTE]: { status: 503, body: { message: "Busy" } } } } },
    { key: "offline", label: "No connection", overrides: { fetch: { isOffline: true } } },
    { key: "send-late", label: "Answers after 10 seconds", overrides: { appServer: { [SURVEY_ROUTE]: { body: { saved: true }, delayMs: LATE_ANSWER_MS } } } },
    { key: "already-answered", label: "Already answered", overrides: { standIn: { storedValues: { [`survey-answered-${ORDER_ID}`]: true } } } },
    { key: "worst-case", label: "Worst case", overrides: { standIn: { translations: LONG_TRANSLATIONS } } },
  ],
};
