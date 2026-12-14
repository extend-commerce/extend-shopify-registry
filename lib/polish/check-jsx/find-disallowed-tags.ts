import { type JsxTag } from "./scan-jsx-tags";

/** The s-* tags a target does not allow. Capitalised components and HTML elements are other checks' business. */
export function findDisallowedTags(tags: readonly JsxTag[], isAllowed: (tagName: string) => boolean): JsxTag[] {
  return tags.filter((tag) => tag.name.startsWith("s-") && !isAllowed(tag.name));
}
