/** How Shopify's images draw a raised container: the near-white surface with a soft shadow. */
export const CARD_SURFACE_DECLARATIONS: readonly string[] = [
  "background: var(--pos-color-surface)",
  "box-shadow: 0 0 var(--pos-space-large) var(--pos-color-shadow)",
];

/** Containers that already are a card, so a box inside one does not draw a second card. */
export const CARD_CONTAINER_TAGS: readonly string[] = ["s-section", "s-pos-block", "s-page", "s-modal", "s-banner"];
