import { ACCOUNT_ORDER_ACTION_TEMPLATE } from "./account-order-action-template";
import { ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE } from "./account-order-status-block-template";
import { ACCOUNT_PROFILE_BLOCK_TEMPLATE } from "./account-profile-block-template";
import { ACCOUNT_LIST_PAGE_TEMPLATE } from "./account-list-page-template";
import { ACCOUNT_ORDER_FORM_PAGE_TEMPLATE } from "./account-order-form-page-template";
import { type TemplateEntry } from "./catalogue";
import { CHECKOUT_PRODUCT_OFFER_TEMPLATE } from "./checkout-product-offer-template";
import { CHECKOUT_THANK_YOU_SURVEY_TEMPLATE } from "./checkout-thank-you-survey-template";
import { CHECKOUT_BANNER_TEMPLATE } from "./checkout-banner-template";
import { CHECKOUT_METAFIELD_FIELD_TEMPLATE } from "./checkout-metafield-field-template";
import { CHECKOUT_ORDER_NOTE_TEMPLATE } from "./checkout-order-note-template";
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
  CHECKOUT_PRODUCT_OFFER_TEMPLATE,
  CHECKOUT_THANK_YOU_SURVEY_TEMPLATE,
  CHECKOUT_BANNER_TEMPLATE,
  CHECKOUT_ORDER_NOTE_TEMPLATE,
  CHECKOUT_METAFIELD_FIELD_TEMPLATE,
  ACCOUNT_ORDER_STATUS_BLOCK_TEMPLATE,
  ACCOUNT_ORDER_ACTION_TEMPLATE,
  ACCOUNT_PROFILE_BLOCK_TEMPLATE,
  ACCOUNT_LIST_PAGE_TEMPLATE,
  ACCOUNT_ORDER_FORM_PAGE_TEMPLATE,
];
