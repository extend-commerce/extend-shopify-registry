import type { ExtensionScenario } from "./extension-scenario";
import { ALL_INSTRUCTIONS_ALLOWED, createStandInSettings } from "./sample-stand-in-settings";
import translations from "@/registry/extend-shopify/checkout/checkout-order-note/locales/en.default.json";

const SAVED_NOTE = "Gate code 4471. Leave the package behind the planter on the porch.";
// The longest note the template allows. A buyer who pastes more is stopped at the limit.
const LONGEST_NOTE =
  "Please ring the bell twice, the first bell is broken. Gate code 4471, then take the path on the left past the garage to the green door at the back. If nobody answers, leave the package behind the planter on the porch and send a photo to my email. Do not leave it with the neighbour at number 12, we are not on speaking terms. Packages left at the front gate get taken, so please do not leave it there. Thank you very much for your help with this";

const DEVELOPER_MESSAGE = "Accelerated checkout does not allow note changes";

export const CHECKOUT_ORDER_NOTE_SCENARIO: ExtensionScenario = {
  name: "checkout-order-note",
  targets: [{ target: "purchase.checkout.block.render", module: "OrderNote" }],
  base: createStandInSettings({ translations, capabilities: [] }),
  graphql: {},
  appServer: {},
  states: [
    { key: "empty", label: "No note yet", overrides: {} },
    { key: "saved", label: "Note saved", overrides: { standIn: { note: SAVED_NOTE } } },
    { key: "longest", label: "Longest note", overrides: { standIn: { note: LONGEST_NOTE } } },
    { key: "slow", label: "Slow save", overrides: { standIn: { changes: { note: { delayMs: 2500 } } } } },
    { key: "late", label: "Answers after 10 seconds", overrides: { standIn: { changes: { note: { delayMs: 11_000 } } } } },
    { key: "save-fails", label: "Save fails", overrides: { standIn: { changes: { note: { failureMessage: DEVELOPER_MESSAGE } } } } },
    {
      key: "not-allowed",
      label: "Instructions say no",
      overrides: { standIn: { instructions: { ...ALL_INSTRUCTIONS_ALLOWED, notes: { canUpdateNote: false } } } },
    },
  ],
};
