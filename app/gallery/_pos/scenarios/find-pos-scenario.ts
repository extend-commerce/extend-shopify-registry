import { POS_ACTION_MENU_ITEM_SCENARIO } from "./pos-action-menu-item-scenario";
import { POS_CART_LINE_ACTION_SCENARIO } from "./pos-cart-line-action-scenario";
import { POS_DETAIL_BLOCK_SCENARIO } from "./pos-detail-block-scenario";
import { POS_FORM_MODAL_SCENARIO } from "./pos-form-modal-scenario";
import { POS_LIST_SELECT_SCENARIO } from "./pos-list-select-scenario";
import { POS_ORDER_ITEMS_ACTION_SCENARIO } from "./pos-order-items-action-scenario";
import type { PosScenario } from "./pos-scenario";
import { POS_SMART_GRID_TILE_SCENARIO } from "./pos-smart-grid-tile-scenario";

const TEMPLATE_SCENARIOS: readonly PosScenario[] = [
  POS_SMART_GRID_TILE_SCENARIO,
  POS_ACTION_MENU_ITEM_SCENARIO,
  POS_DETAIL_BLOCK_SCENARIO,
  POS_FORM_MODAL_SCENARIO,
  POS_LIST_SELECT_SCENARIO,
  POS_CART_LINE_ACTION_SCENARIO,
  POS_ORDER_ITEMS_ACTION_SCENARIO,
];

/**
 * Finds the scenario of a POS preview by template name. The throwaway test extension answers outside a production
 * build only, so it never shows on the live site.
 */
export async function findPosScenario(name: string): Promise<PosScenario | null> {
  const templateScenario = TEMPLATE_SCENARIOS.find((scenario) => scenario.name === name);
  if (templateScenario) return templateScenario;
  if (process.env.NODE_ENV !== "production") {
    const { POS_FIXTURE_NAME, POS_FIXTURE_SCENARIO } = await import("@/tests/fixtures/pos-extension/scenario");
    if (name === POS_FIXTURE_NAME) return POS_FIXTURE_SCENARIO;
  }
  return null;
}
