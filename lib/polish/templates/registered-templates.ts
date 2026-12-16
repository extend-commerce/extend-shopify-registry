import { type TemplateEntry } from "./catalogue";
import { CREATE_PAGE_TEMPLATE } from "./create-page-template";
import { DETAIL_PAGE_TEMPLATE } from "./detail-page-template";
import { EMPTY_STATE_TEMPLATE } from "./empty-state-template";
import { HOME_PAGE_TEMPLATE } from "./home-page-template";
import { IMPORT_PAGE_TEMPLATE } from "./import-page-template";
import { LIST_PAGE_TEMPLATE } from "./list-page-template";
import { ONBOARDING_TEMPLATE } from "./onboarding-template";
import { REPORT_PAGE_TEMPLATE } from "./report-page-template";
import { POS_ACTION_MENU_ITEM_TEMPLATE } from "./pos-action-menu-item-template";
import { POS_CART_LINE_ACTION_TEMPLATE } from "./pos-cart-line-action-template";
import { POS_DETAIL_BLOCK_TEMPLATE } from "./pos-detail-block-template";
import { POS_FORM_MODAL_TEMPLATE } from "./pos-form-modal-template";
import { POS_LIST_SELECT_TEMPLATE } from "./pos-list-select-template";
import { POS_ORDER_ITEMS_ACTION_TEMPLATE } from "./pos-order-items-action-template";
import { POS_SMART_GRID_TILE_TEMPLATE } from "./pos-smart-grid-tile-template";
import { SETTINGS_PAGE_TEMPLATE } from "./settings-page-template";

// Add a new template here, and import its built registry JSON in built-registry.ts.
export const REGISTERED_TEMPLATES: readonly TemplateEntry[] = [
  LIST_PAGE_TEMPLATE,
  DETAIL_PAGE_TEMPLATE,
  SETTINGS_PAGE_TEMPLATE,
  EMPTY_STATE_TEMPLATE,
  ONBOARDING_TEMPLATE,
  HOME_PAGE_TEMPLATE,
  CREATE_PAGE_TEMPLATE,
  IMPORT_PAGE_TEMPLATE,
  REPORT_PAGE_TEMPLATE,
  POS_SMART_GRID_TILE_TEMPLATE,
  POS_ACTION_MENU_ITEM_TEMPLATE,
  POS_DETAIL_BLOCK_TEMPLATE,
  POS_FORM_MODAL_TEMPLATE,
  POS_LIST_SELECT_TEMPLATE,
  POS_CART_LINE_ACTION_TEMPLATE,
  POS_ORDER_ITEMS_ACTION_TEMPLATE,
];
