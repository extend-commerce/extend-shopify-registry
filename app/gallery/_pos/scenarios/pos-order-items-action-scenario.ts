import translations from "@/registry/extend-shopify/pos/pos-order-items-action/locales/en.default.json";

import type { GraphqlFixture } from "../apis/fetch-stand-in";
import { listNativeOrderLines } from "./pos-order-items-server";
import type { PosScenario } from "./pos-scenario";

const ORDER = { id: 5001, name: "#1001" };
const MANY_LINES = 60;
const HOLD_MS = 10 * 60 * 1000;
const SUBMIT_DELAY_MS = 4000;
// The second line is refused, so a state with a refusal shows one refused and the rest sent.
const REFUSED_LINE_NUMBERS = [2];

// The page never answers, so the loading view stays until the template's own timeout turns it into the failed view.
const HELD_LINES: GraphqlFixture = { data: { order: { lineItems: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } }, delayMs: HOLD_MS };

// The longest wording a translator could ship for the menu item and the modal, so the gallery shows how they cut off.
const LONG_TRANSLATIONS = {
  ...translations,
  menu_item_label: "Send the items from this order in to be repaired by the team",
  modal_heading: "Send the items from this order in for repair",
  note_label: "Describe what is wrong with the items you are sending in for repair",
  submit_button: "Send these items to the repair team",
};

export const POS_ORDER_ITEMS_ACTION_SCENARIO: PosScenario = {
  name: "pos-order-items-action",
  targets: [
    { target: "pos.order-details.action.menu-item.render", module: "MenuItem" },
    { target: "pos.order-details.action.render", module: "ActionModal" },
  ],
  base: { connectivity: "Connected", cart: { lineItems: [] }, catalogue: {}, context: { order: ORDER }, translations, session: {} },
  graphql: {},
  orderItems: {},
  nativeLines: listNativeOrderLines(),
  states: [
    { key: "menu-item", label: "Menu item", overrides: {} },
    { key: "loading", label: "Loading", overrides: { isModalOpen: true, graphql: { OrderLines: HELD_LINES } } },
    { key: "ready", label: "Ready", overrides: { isModalOpen: true } },
    { key: "empty", label: "Nothing to repair", overrides: { isModalOpen: true, orderItems: { isFullyRefunded: true } } },
    { key: "submitting", label: "Submitting (choose an item, add a note, tap Send)", overrides: { isModalOpen: true, repairBackend: { delayMs: SUBMIT_DELAY_MS } } },
    { key: "done", label: "Done (choose an item, add a note, tap Send)", overrides: { isModalOpen: true } },
    {
      key: "some-refused",
      label: "Some items refused (choose the first three items, add a note, tap Send)",
      overrides: { isModalOpen: true, repairBackend: { refusedLineNumbers: REFUSED_LINE_NUMBERS } },
    },
    {
      key: "failed",
      label: "Request fails (choose an item, add a note, tap Send)",
      overrides: { isModalOpen: true, repairBackend: { failure: { status: 503, message: "The repair service is down" } } },
    },
    {
      key: "refused",
      label: "App refuses (choose an item, add a note, tap Send)",
      overrides: { isModalOpen: true, repairBackend: { failure: { status: 400, message: "Repairs aren’t open for this order yet" } } },
    },
    { key: "timed-out", label: "Timed out (choose an item, add a note, tap Send)", overrides: { isModalOpen: true, repairBackend: { delayMs: HOLD_MS } } },
    { key: "load-failed", label: "Load fails", overrides: { isModalOpen: true, fetch: { failureMessage: "The orders service is down" } } },
    { key: "offline", label: "Offline", overrides: { isModalOpen: true, connectivity: "Disconnected" } },
    {
      key: "worst-case",
      label: "Worst case",
      overrides: { isModalOpen: true, translations: LONG_TRANSLATIONS, orderItems: { lineCount: MANY_LINES, hasLongNames: true } },
    },
    { key: "worst-case-menu-item", label: "Worst case menu item", overrides: { translations: LONG_TRANSLATIONS } },
  ],
};
