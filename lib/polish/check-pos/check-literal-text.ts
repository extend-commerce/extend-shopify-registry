import { describeTag, type PosCheck, type PosRawFlag } from "./pos-check";
import { readAttributeString } from "./scan-jsx-tags";

const TEXT_ATTRIBUTES = ["heading", "subheading", "label", "placeholder", "details", "error", "accessibilityLabel", "title"];
const HTML_ENTITY = /&(?:#\d+|#x[\da-f]+|[a-z]+);/gi;
const LETTER = /\p{L}/u;

const MESSAGE = "This text is written in the code. Text that staff read comes from the locale file.";
const FIX_HINT =
  'Add the string to the locale file and write shopify.i18n.translate("key") here. Then run check_copy on the locale value.';

function hasLetters(text: string): boolean {
  return LETTER.test(text.replace(HTML_ENTITY, ""));
}

function toFlag(offset: number, found: string): PosRawFlag {
  return { ruleId: "POS-CPY-05", offset, found, message: MESSAGE, fixHint: FIX_HINT };
}

/**
 * Reads JSX text and plain string values of the text attributes. It does not read a template
 * literal with `${...}`, or a string kept in a variable.
 */
export const checkLiteralText: PosCheck = {
  ruleId: "POS-CPY-05",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags.flatMap((tag) => {
      const textFlags = tag.textParts.filter((part) => hasLetters(part.text)).map((part) => toFlag(part.offset, part.text));
      const attributeFlags = tag.attributes
        .filter((attribute) => TEXT_ATTRIBUTES.includes(attribute.name))
        .flatMap((attribute) => {
          const value = readAttributeString(tag, attribute.name);
          return value !== null && hasLetters(value) ? [toFlag(attribute.offset, `${describeTag(tag)} ${attribute.name}="${value}"`)] : [];
        });
      return [...attributeFlags, ...textFlags];
    }),
};
