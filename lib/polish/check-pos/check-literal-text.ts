import { findLiteralTextHits } from "../check-jsx/find-literal-text";
import { type PosCheck, type PosRawFlag } from "./pos-check";

const TEXT_ATTRIBUTES = ["heading", "subheading", "label", "placeholder", "details", "error", "accessibilityLabel", "title"];

const MESSAGE = "This text is written in the code. Text that staff read comes from the locale file.";
const FIX_HINT =
  'Add the string to the locale file and write shopify.i18n.translate("key") here. Then run check_copy on the locale value.';

/**
 * Reads JSX text and plain string values of the text attributes. It does not read a template
 * literal with `${...}`, or a string kept in a variable.
 */
export const checkLiteralText: PosCheck = {
  ruleId: "POS-CPY-05",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    findLiteralTextHits(tags, TEXT_ATTRIBUTES).map((hit) => ({
      ruleId: "POS-CPY-05",
      offset: hit.offset,
      found: hit.attributeName === null ? hit.text : `<${hit.tagName}> ${hit.attributeName}="${hit.text}"`,
      message: MESSAGE,
      fixHint: FIX_HINT,
    })),
};
