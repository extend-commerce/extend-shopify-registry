import { z } from "zod";

import accountOrderActionItem from "@/public/r/account-order-action.json";
import accountOrderStatusBlockItem from "@/public/r/account-order-status-block.json";
import accountProfileBlockItem from "@/public/r/account-profile-block.json";
import accountListPageItem from "@/public/r/account-list-page.json";
import accountOrderFormPageItem from "@/public/r/account-order-form-page.json";
import bannedWordsItem from "@/public/r/polish-banned-words.json";
import checkoutProductOfferItem from "@/public/r/checkout-product-offer.json";
import checkoutThankYouSurveyItem from "@/public/r/checkout-thank-you-survey.json";
import checklistsExtensionsItem from "@/public/r/polish-checklists-extensions.json";
import checklistsItem from "@/public/r/polish-checklists.json";
import checklistsPosItem from "@/public/r/polish-checklists-pos.json";
import checkoutBannerItem from "@/public/r/checkout-banner.json";
import checkoutMetafieldFieldItem from "@/public/r/checkout-metafield-field.json";
import checkoutOrderNoteItem from "@/public/r/checkout-order-note.json";
import copyRulesItem from "@/public/r/polish-rules-copy.json";
import designRulesItem from "@/public/r/polish-rules-design.json";
import detailPageItem from "@/public/r/detail-page.json";
import emptyStateItem from "@/public/r/empty-state.json";
import emptyStatesRulesItem from "@/public/r/polish-rules-empty-states.json";
import extensionComponentsRulesItem from "@/public/r/polish-rules-extension-components.json";
import extensionDataRulesItem from "@/public/r/polish-rules-extension-data.json";
import extensionTargetsRulesItem from "@/public/r/polish-rules-extension-targets.json";
import errorsRulesItem from "@/public/r/polish-rules-errors.json";
import formsRulesItem from "@/public/r/polish-rules-forms.json";
import layoutRulesItem from "@/public/r/polish-rules-layout.json";
import listPageItem from "@/public/r/list-page.json";
import listPageSavedViewsItem from "@/public/r/list-page-saved-views.json";
import onboardingItem from "@/public/r/onboarding.json";
import onboardingRulesItem from "@/public/r/polish-rules-onboarding.json";
import posComponentsRulesItem from "@/public/r/polish-rules-pos-components.json";
import posDeviceRulesItem from "@/public/r/polish-rules-pos-device.json";
import posTargetsRulesItem from "@/public/r/polish-rules-pos-targets.json";
import posActionMenuItemItem from "@/public/r/pos-action-menu-item.json";
import posDetailBlockItem from "@/public/r/pos-detail-block.json";
import posFormModalItem from "@/public/r/pos-form-modal.json";
import posListSelectItem from "@/public/r/pos-list-select.json";
import posSmartGridTileItem from "@/public/r/pos-smart-grid-tile.json";
import settingsPageItem from "@/public/r/settings-page.json";
import tablesRulesItem from "@/public/r/polish-rules-tables.json";

import { type RuleTopic } from "./rules/schema";
import { type Surface } from "./surface";

const builtItemSchema = z.object({
  name: z.string(),
  files: z.array(z.object({ path: z.string(), content: z.string() })).length(1),
});

// These are the files `shadcn build` writes to public/r, so the MCP serves exactly
// what `npx shadcn add` installs. Importing them also bundles them into the route.
const RULES_ITEMS: Record<RuleTopic, unknown> = {
  copy: copyRulesItem,
  design: designRulesItem,
  layout: layoutRulesItem,
  tables: tablesRulesItem,
  forms: formsRulesItem,
  errors: errorsRulesItem,
  "empty states": emptyStatesRulesItem,
  onboarding: onboardingRulesItem,
  "pos targets": posTargetsRulesItem,
  "pos components": posComponentsRulesItem,
  "pos device": posDeviceRulesItem,
  "extension targets": extensionTargetsRulesItem,
  "extension components": extensionComponentsRulesItem,
  "extension data": extensionDataRulesItem,
};

function readContent(item: unknown): string {
  return builtItemSchema.parse(item).files[0].content;
}

export function readBuiltRulesMarkdown(topic: RuleTopic): string {
  return readContent(RULES_ITEMS[topic]);
}

// One checklists item per surface. A surface with no item has no checklists yet.
const CHECKLISTS_ITEMS: Partial<Record<Surface, unknown>> = {
  admin: checklistsItem,
  pos: checklistsPosItem,
  checkout: checklistsExtensionsItem,
  "customer-account": checklistsExtensionsItem,
};

export function hasBuiltChecklists(surface: Surface): boolean {
  return CHECKLISTS_ITEMS[surface] !== undefined;
}

export function readBuiltChecklistsMarkdown(surface: Surface = "admin"): string {
  const item = CHECKLISTS_ITEMS[surface];
  if (item === undefined) throw new Error(`There are no built checklists for the ${surface} surface`);
  return readContent(item);
}

export function readBuiltBannedWordsJson(): string {
  return readContent(bannedWordsItem);
}

const builtCodeItemSchema = z.object({
  name: z.string(),
  registryDependencies: z.array(z.string()).optional(),
  files: z.array(z.object({ target: z.string(), content: z.string() })).min(1),
});

export type BuiltCodeFile = { target: string; content: string };

// Keyed by registry item name. A template's `codeSource` and its optional parts' names are keys here.
const CODE_ITEMS: Record<string, unknown> = {
  "list-page": listPageItem,
  "list-page-saved-views": listPageSavedViewsItem,
  "detail-page": detailPageItem,
  "settings-page": settingsPageItem,
  "empty-state": emptyStateItem,
  onboarding: onboardingItem,
  "account-order-action": accountOrderActionItem,
  "account-order-status-block": accountOrderStatusBlockItem,
  "account-profile-block": accountProfileBlockItem,
  "pos-smart-grid-tile": posSmartGridTileItem,
  "pos-action-menu-item": posActionMenuItemItem,
  "pos-detail-block": posDetailBlockItem,
  "pos-form-modal": posFormModalItem,
  "pos-list-select": posListSelectItem,
  "checkout-product-offer": checkoutProductOfferItem,
  "checkout-thank-you-survey": checkoutThankYouSurveyItem,
  "checkout-banner": checkoutBannerItem,
  "checkout-order-note": checkoutOrderNoteItem,
  "checkout-metafield-field": checkoutMetafieldFieldItem,
  "account-list-page": accountListPageItem,
  "account-order-form-page": accountOrderFormPageItem,
};

function readCodeItem(codeSource: string): z.infer<typeof builtCodeItemSchema> {
  const item = CODE_ITEMS[codeSource];
  if (item === undefined) throw new Error(`No built registry item named "${codeSource}"`);
  return builtCodeItemSchema.parse(item);
}

export function readBuiltCodeFiles(codeSource: string): BuiltCodeFile[] {
  return readCodeItem(codeSource).files;
}

export function readBuiltRegistryDependencies(codeSource: string): string[] {
  return readCodeItem(codeSource).registryDependencies ?? [];
}
