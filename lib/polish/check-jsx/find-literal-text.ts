import { readAttributeString, type JsxTag } from "./scan-jsx-tags";

const HTML_ENTITY = /&(?:#\d+|#x[\da-f]+|[a-z]+);/gi;
const LETTER = /\p{L}/u;
const PLAIN_STRING_EXPRESSION = /^(?:"([^"\\]*)"|'([^'\\]*)'|`([^`$\\]*)`)$/;

export type LiteralTextHit = {
  offset: number;
  text: string;
  tagName: string;
  /** The attribute that holds the text. null when the text is written between the tags. */
  attributeName: string | null;
};

function hasLetters(text: string): boolean {
  return LETTER.test(text.replace(HTML_ENTITY, ""));
}

function findAttributeHits(tag: JsxTag, textAttributes: readonly string[]): LiteralTextHit[] {
  return tag.attributes
    .filter((attribute) => textAttributes.includes(attribute.name))
    .flatMap((attribute) => {
      const value = readAttributeString(tag, attribute.name);
      return value !== null && hasLetters(value) ? [{ offset: attribute.offset, text: value, tagName: tag.name, attributeName: attribute.name }] : [];
    });
}

function findTextHits(tag: JsxTag): LiteralTextHit[] {
  return tag.textParts.filter((part) => hasLetters(part.text)).map((part) => ({ offset: part.offset, text: part.text, tagName: tag.name, attributeName: null }));
}

/**
 * Reads JSX text and plain string values of the given text attributes. It does not read a template
 * literal with `${...}`, or a string kept in a variable. Per tag, attribute hits come before text hits.
 */
export function findLiteralTextHits(tags: readonly JsxTag[], textAttributes: readonly string[]): LiteralTextHit[] {
  return tags.flatMap((tag) => [...findAttributeHits(tag, textAttributes), ...findTextHits(tag)]);
}

/** Text that is a plain string inside braces between the tags, such as `<s-text>{"Save note"}</s-text>`. */
export function findExpressionTextHits(tags: readonly JsxTag[]): LiteralTextHit[] {
  return tags.flatMap((tag) =>
    tag.expressionChildren.flatMap((expression) => {
      const match = PLAIN_STRING_EXPRESSION.exec(expression.text);
      const text = match?.slice(1).find((group) => group !== undefined);
      return text !== undefined && hasLetters(text) ? [{ offset: expression.offset, text, tagName: tag.name, attributeName: null }] : [];
    }),
  );
}
