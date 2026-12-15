import { ACCOUNT_ELEMENT_CLASSES } from "./account-elements";
import { CHIP_ELEMENT_CLASSES } from "./chip-elements";
import { DIALOG_ELEMENT_CLASSES } from "./dialog-elements";
import { DISCLOSURE_ELEMENT_CLASSES } from "./disclosure-elements";
import { MEDIA_ELEMENT_CLASSES } from "./media-elements";
import { POPOVER_ELEMENT_CLASSES } from "./popover-elements";
import { STAND_IN_ELEMENT_CLASSES } from "./stand-in-elements";
import type { PosElement } from "../../_pos/elements/pos-element";

/** The overlay, media, chip and customer account tags. `define-extension-elements.ts` takes them as one family. */
export const OVERLAY_MEDIA_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  ...DIALOG_ELEMENT_CLASSES,
  ...POPOVER_ELEMENT_CLASSES,
  ...DISCLOSURE_ELEMENT_CLASSES,
  ...MEDIA_ELEMENT_CLASSES,
  ...STAND_IN_ELEMENT_CLASSES,
  ...CHIP_ELEMENT_CLASSES,
  ...ACCOUNT_ELEMENT_CLASSES,
];
