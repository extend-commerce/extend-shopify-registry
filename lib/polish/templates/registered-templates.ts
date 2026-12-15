import { ACCOUNT_ORDER_ACTION_TEMPLATE } from "./account-order-action-template";
import { ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE } from "./account-order-status-block-template";
import { ACCOUNT_PROFILE_BLOCK_TEMPLATE } from "./account-profile-block-template";
import { type TemplateEntry } from "./catalogue";
import { DETAIL_PAGE_TEMPLATE } from "./detail-page-template";
import { EMPTY_STATE_TEMPLATE } from "./empty-state-template";
import { LIST_PAGE_TEMPLATE } from "./list-page-template";
import { ONBOARDING_TEMPLATE } from "./onboarding-template";
import { POS_ACTION_MENU_ITEM_TEMPLATE } from "./pos-action-menu-item-template";
import { POS_DETAIL_BLOCK_TEMPLATE } from "./pos-detail-block-template";
import { POS_FORM_MODAL_TEMPLATE } from "./pos-form-modal-template";
import { POS_LIST_SELECT_TEMPLATE } from "./pos-list-select-template";
import { POS_SMART_GRID_TILE_TEMPLATE } from "./pos-smart-grid-tile-template";
import { SETTINGS_PAGE_TEMPLATE } from "./settings-page-template";

// Add a new template here, and import its built registry JSON in built-registry.ts.
export const REGISTERED_TEMPLATES: readonly TemplateEntry[] = [
  LIST_PAGE_TEMPLATE,
  DETAIL_PAGE_TEMPLATE,
  SETTINGS_PAGE_TEMPLATE,
  EMPTY_STATE_TEMPLATE,
  ONBOARDING_TEMPLATE,
  POS_SMART_GRID_TILE_TEMPLATE,
  POS_ACTION_MENU_ITEM_TEMPLATE,
  POS_DETAIL_BLOCK_TEMPLATE,
  POS_FORM_MODAL_TEMPLATE,
  POS_LIST_SELECT_TEMPLATE,
  ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE,
  ACCOUNT_ORDER_ACTION_TEMPLATE,
  ACCOUNT_PROFILE_BLOCK_TEMPLATE,
];
