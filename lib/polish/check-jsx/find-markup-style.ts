import { isHtmlElement, STYLE_ATTRIBUTES } from "./markup";
import { type JsxTag } from "./scan-jsx-tags";

export type MarkupStyleHit = {
  offset: number;
  kind: "style-element" | "html-element" | "style-attribute";
  /** The tag name, or the attribute name for a style attribute. */
  name: string;
};

/** A `<style>` element, an HTML element or a class, className or style attribute on the tag. */
export function findMarkupStyleHits(tag: JsxTag): MarkupStyleHit[] {
  if (tag.name === "style") return [{ offset: tag.offset, kind: "style-element", name: tag.name }];
  const elementHits: MarkupStyleHit[] = isHtmlElement(tag.name) ? [{ offset: tag.offset, kind: "html-element", name: tag.name }] : [];
  const attributeHits = tag.attributes
    .filter((attribute) => (STYLE_ATTRIBUTES as readonly string[]).includes(attribute.name))
    .map((attribute): MarkupStyleHit => ({ offset: attribute.offset, kind: "style-attribute", name: attribute.name }));
  return [...elementHits, ...attributeHits];
}
