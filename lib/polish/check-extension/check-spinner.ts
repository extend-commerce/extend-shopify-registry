import { type JsxTag } from "../check-jsx/scan-jsx-tags";
import { BOTH_SURFACES, createFlag, hasAttribute, type ExtensionCheck } from "./extension-check";

// Leaf tags that draw no text. Any other tag beside a spinner could hold the words that name the wait.
const TAGS_WITHOUT_TEXT = new Set(["s-spinner", "s-icon", "s-divider", "s-image", "s-product-thumbnail", "s-progress", "s-payment-icon", "s-qr-code", "s-skeleton-paragraph"]);

function hasPossibleTextBeside(spinner: JsxTag): boolean {
  const parent = spinner.parent;
  if (!parent) return false;
  if (parent.textParts.length > 0 || parent.hasExpressionChild) return true;
  return parent.children.some((sibling) => sibling !== spinner && !sibling.isInExpression && !TAGS_WITHOUT_TEXT.has(sibling.name));
}

/** Flags only a spinner with no name and nothing beside it that could be text. */
export const checkSpinnerName: ExtensionCheck = {
  ruleId: "EXT-FDB-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => tag.name === "s-spinner" && !hasAttribute(tag, "accessibilityLabel") && !tag.hasSpread && !hasPossibleTextBeside(tag))
      .map((tag) =>
        createFlag("EXT-FDB-01", tag.offset, "<s-spinner>", "A spinner has an accessibilityLabel, or text beside it that names the wait.", "Add accessibilityLabel, or put an s-text next to the spinner. A button uses loading."),
      ),
};
