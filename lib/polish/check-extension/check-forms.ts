import { readAttributeString, type JsxTag } from "../check-jsx/scan-jsx-tags";
import { BOTH_SURFACES, createFlag, hasAttribute, type ExtensionCheck, type ExtensionRawFlag } from "./extension-check";

// Every tag whose types in @shopify/ui-extensions 2026.10.3 have a label prop (extension-checks.test.ts lists them again from the package).
export const LABELLED_TAGS: readonly string[] = [
  "s-checkbox",
  "s-choice-list",
  "s-consent-checkbox",
  "s-consent-phone-field",
  "s-date-field",
  "s-drop-zone",
  "s-email-field",
  "s-money-field",
  "s-number-field",
  "s-password-field",
  "s-phone-field",
  "s-select",
  "s-switch",
  "s-text-area",
  "s-text-field",
  "s-url-field",
];
// A checkbox or switch can be named by what is written inside it, or by a child in its label slot.
const NAMED_BY_CONTENT = new Set(["s-checkbox", "s-switch", "s-consent-checkbox"]);

function isNamedByContent(tag: JsxTag): boolean {
  const hasLabelSlot = tag.children.some((child) => readAttributeString(child, "slot") === "label");
  if (hasLabelSlot) return true;
  return NAMED_BY_CONTENT.has(tag.name) && (tag.textParts.length > 0 || tag.hasExpressionChild || tag.children.length > 0);
}

export const checkFieldLabel: ExtensionCheck = {
  ruleId: "EXT-FRM-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => LABELLED_TAGS.includes(tag.name) && !hasAttribute(tag, "label") && !hasAttribute(tag, "accessibilityLabel") && !tag.hasSpread && !isNamedByContent(tag))
      .map((tag) => createFlag("EXT-FRM-01", tag.offset, `<${tag.name}>`, "Every field has a visible label, or a label kept for assistive tech.", "Add label, or labelAccessibilityVisibility with an accessible name.")),
};

function findNearestForm(tag: JsxTag): JsxTag | null {
  let parent = tag.parent;
  while (parent) {
    if (parent.name === "s-form") return parent;
    parent = parent.parent;
  }
  return null;
}

export const checkOneSubmit: ExtensionCheck = {
  ruleId: "EXT-FRM-06",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) =>
    tags
      .filter((tag) => tag.name === "s-form")
      .flatMap((form): ExtensionRawFlag[] => {
        // A button inside a `{...}` may be one of several branches that never show together, so only written-out buttons count.
        const submits = tags.filter((tag) => tag.name === "s-button" && !tag.isInExpression && findNearestForm(tag) === form && readAttributeString(tag, "type") === "submit");
        return submits.slice(1).map((tag) => createFlag("EXT-FRM-06", tag.offset, "<s-button>", "A form has one submit button.", 'Keep one type="submit". Make the other type="button".'));
      }),
};
