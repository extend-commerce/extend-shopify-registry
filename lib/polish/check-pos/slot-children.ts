import { readAttributeString, type JsxTag } from "./scan-jsx-tags";

export const SECONDARY_ACTIONS_SLOT = "secondary-actions";
export const ACCESSORY_SLOT = "accessory";

/**
 * The tags written directly inside `parent` with `slot="<slotName>"`. Tags written inside a `{...}`
 * expression are left out, because `{a ? <s-button slot=... /> : <s-button slot=... />}` shows one.
 */
export function findSlotChildren(parent: JsxTag, slotName: string): JsxTag[] {
  return parent.children.filter((child) => !child.isInExpression && readAttributeString(child, "slot") === slotName);
}

/** Every slot child after the first one, in every tag named `parentName`. */
export function findExtraSlotChildren(tags: JsxTag[], parentName: string, slotName: string): JsxTag[] {
  return tags.filter((tag) => tag.name === parentName).flatMap((parent) => findSlotChildren(parent, slotName).slice(1));
}
