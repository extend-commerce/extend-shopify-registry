/**
 * The POS tags that Shopify's types declare and the previewer does not draw yet. The tag list test
 * demands that these and the defined elements together are exactly the package's tags. Whoever adds an
 * element takes its tag out of this list. When it is empty, delete it and the test turns strict.
 */
export const PENDING_TAGS: readonly string[] = [
  // Actions
  "s-button",
  "s-clickable",
  "s-link",
  "s-tile",
  // Feedback
  "s-badge",
  "s-banner",
  "s-modal",
  "s-spinner",
  // Forms
  "s-choice",
  "s-choice-list",
  "s-date-field",
  "s-date-picker",
  "s-date-spinner",
  "s-email-field",
  "s-number-field",
  "s-search-field",
  "s-switch",
  "s-text-area",
  "s-text-field",
  "s-time-field",
  "s-time-picker",
  // Media
  "s-embed",
  "s-icon",
  "s-image",
  "s-qr-code",
];
