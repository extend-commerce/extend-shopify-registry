/**
 * The POS extension targets and the components each one allows, read from the 2026-10 types of
 * `@shopify/ui-extensions` (the `*Components` unions in `point-of-sale/components/targets`) and
 * Shopify's targets page: https://shopify.dev/docs/api/pos-ui-extensions/latest/targets
 */

export const POS_TAGS = [
  "s-badge",
  "s-banner",
  "s-box",
  "s-button",
  "s-choice",
  "s-choice-list",
  "s-clickable",
  "s-date-field",
  "s-date-picker",
  "s-date-spinner",
  "s-divider",
  "s-email-field",
  "s-embed",
  "s-empty-state",
  "s-heading",
  "s-icon",
  "s-image",
  "s-link",
  "s-modal",
  "s-number-field",
  "s-page",
  "s-pos-block",
  "s-pos-list",
  "s-qr-code",
  "s-scroll-box",
  "s-search-field",
  "s-section",
  "s-spinner",
  "s-stack",
  "s-switch",
  "s-tab",
  "s-tab-list",
  "s-tab-panel",
  "s-tabs",
  "s-text",
  "s-text-area",
  "s-text-field",
  "s-tile",
  "s-time-field",
  "s-time-picker",
] as const;

export type PosTag = (typeof POS_TAGS)[number];

export type PosTargetKind = "tile" | "menu-item" | "block" | "modal" | "background";

const BLOCK_TAGS: readonly PosTag[] = [
  "s-badge",
  "s-box",
  "s-button",
  "s-date-picker",
  "s-date-spinner",
  "s-heading",
  "s-icon",
  "s-image",
  "s-modal",
  "s-pos-block",
  "s-section",
  "s-stack",
  "s-text",
  "s-time-picker",
];

// Shopify's docs count 34 components for modal targets. They count a tab family and a choice
// list with its choices as one component each. Counted as tags, a modal target allows 38.
const MODAL_EXCLUDED_TAGS: readonly PosTag[] = ["s-tile", "s-qr-code"];

const ALLOWED_TAGS_BY_KIND: Record<PosTargetKind, readonly PosTag[]> = {
  tile: ["s-tile"],
  "menu-item": ["s-button"],
  block: BLOCK_TAGS,
  modal: POS_TAGS.filter((tag) => !MODAL_EXCLUDED_TAGS.includes(tag)),
  background: [],
};

const SCREENS_WITH_BLOCK = [
  "customer-details",
  "draft-order-details",
  "order-details",
  "product-details",
  "purchase.post",
  "register-details",
] as const;

const TARGET_KINDS_BY_NAME = new Map<string, PosTargetKind>([
  ["pos.home.tile.render", "tile"],
  ["pos.home.modal.render", "modal"],
  ["pos.cart.line-item-details.action.menu-item.render", "menu-item"],
  ["pos.cart.line-item-details.action.render", "modal"],
  ["pos.app.ready.data", "background"],
  ...SCREENS_WITH_BLOCK.flatMap((screen): [string, PosTargetKind][] => [
    [`pos.${screen}.action.menu-item.render`, "menu-item"],
    [`pos.${screen}.action.render`, "modal"],
    [`pos.${screen}.block.render`, "block"],
  ]),
]);

export type PosTarget = { name: string; kind: PosTargetKind };

export const POS_TARGET_NAMES: readonly string[] = [...TARGET_KINDS_BY_NAME.keys()];

export function findPosTarget(name: string): PosTarget | null {
  const kind = TARGET_KINDS_BY_NAME.get(name);
  return kind === undefined ? null : { name, kind };
}

export function isPosTag(tagName: string): tagName is PosTag {
  return (POS_TAGS as readonly string[]).includes(tagName);
}

export function getAllowedTags(kind: PosTargetKind): readonly PosTag[] {
  return ALLOWED_TAGS_BY_KIND[kind];
}

export function isTagAllowed(kind: PosTargetKind, tagName: string): boolean {
  return (getAllowedTags(kind) as readonly string[]).includes(tagName);
}
