import { ACTION_ELEMENT_CLASSES } from "./action-elements";
import { FEEDBACK_ELEMENT_CLASSES } from "./feedback-elements";
import { FORM_ELEMENT_FAMILY } from "./form-element-classes";
import { LAYOUT_ELEMENT_CLASSES } from "./layout-elements";
import { PAGE_ELEMENT_CLASSES } from "./page-elements";
import { OVERLAY_MEDIA_ELEMENT_CLASSES } from "./overlay-media-family";
import { TEXT_ELEMENT_CLASSES } from "./text-elements";
import type { PosElement } from "../../_pos/elements/pos-element";

/** One list per family. A later family is another import and another line here. */
export const EXTENSION_ELEMENT_FAMILIES: readonly (readonly (typeof PosElement)[])[] = [
  LAYOUT_ELEMENT_CLASSES,
  TEXT_ELEMENT_CLASSES,
  ACTION_ELEMENT_CLASSES,
  FEEDBACK_ELEMENT_CLASSES,
  PAGE_ELEMENT_CLASSES,
  FORM_ELEMENT_FAMILY,
  OVERLAY_MEDIA_ELEMENT_CLASSES,
];

export const EXTENSION_ELEMENT_CLASSES: readonly (typeof PosElement)[] = EXTENSION_ELEMENT_FAMILIES.flat();

export function defineExtensionElements(): void {
  for (const elementClass of EXTENSION_ELEMENT_CLASSES) elementClass.define();
}
