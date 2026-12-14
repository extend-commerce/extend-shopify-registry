import { findExpressionTextHits, findLiteralTextHits, type LiteralTextHit } from "../check-jsx/find-literal-text";
import { BOTH_SURFACES, createFlag, type ExtensionCheck, type ExtensionRawFlag } from "./extension-check";

// The string props of @shopify/ui-extensions 2026.10.3 that a buyer reads or hears. The others (name, value,
// href, src, id, initials, content, text) are data, not words in the buyer's language. An empty alt marks decoration and passes.
const TEXT_ATTRIBUTES = ["heading", "subheading", "label", "placeholder", "details", "error", "accessibilityLabel", "alt", "title", "prefix", "suffix"];
// A tag name, then a space, a slash or the end. `<support@example.com>` is an address, not a tag.
const HTML_TAG = /<\/?[a-z][a-z0-9-]*(?:\s[^>]*|\/)?>/i;

const MESSAGE = "Text a buyer can read comes from a locale file through translate.";

function toFlag(hit: LiteralTextHit): ExtensionRawFlag {
  if (hit.attributeName !== null) {
    return createFlag("EXT-CPY-01", hit.offset, `${hit.attributeName}="${hit.text}"`, MESSAGE, "Pass the translated string, not a quoted literal.");
  }
  return createFlag("EXT-CPY-01", hit.offset, hit.text, MESSAGE, 'Write shopify.i18n.translate("key") and put the words in the locale file.');
}

/** Text between the tags, a plain string in braces between the tags, and the text attributes above. */
export const checkLiteralText: ExtensionCheck = {
  ruleId: "EXT-CPY-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ tags }) => [...findLiteralTextHits(tags, TEXT_ATTRIBUTES), ...findExpressionTextHits(tags)].map(toFlag),
};

function isJsonObject(source: string): boolean {
  const trimmed = source.trim();
  if (!trimmed.startsWith("{")) return false;
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }
}

/** A locale file is a JSON object. A string value in it holds no HTML tag. A key never counts. */
export const checkLocaleHtml: ExtensionCheck = {
  ruleId: "EXT-CPY-01",
  surfaces: BOTH_SURFACES,
  needsTarget: false,
  run: ({ source, script }) => {
    if (!isJsonObject(source)) return [];
    return script.literals
      .filter((literal) => HTML_TAG.test(literal.text) && !/^\s*:/.test(script.code.slice(literal.end + 1)))
      .map((literal) => createFlag("EXT-CPY-01", literal.start, literal.text, "A locale value contains no HTML.", "Remove the tags. The component draws the emphasis."));
  },
};
