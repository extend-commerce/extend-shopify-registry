/**
 * The POS tags that Shopify's types declare and the previewer does not draw yet. The tag list test
 * demands that these and the defined elements together are exactly the package's tags. Whoever adds an
 * element takes its tag out of this list. When it is empty (P7 and P8 both merged, 40 tags defined),
 * delete this file, drop its import from pos-types-drift.test.ts, and make the tag list test assert that
 * the defined tags equal the package's tags, with a count of exactly 40. Whichever PR merges second does it.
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
  // Media
  "s-embed",
  "s-icon",
  "s-image",
  "s-qr-code",
];
