import type { PosElement } from "../../_pos/elements/pos-element";
import { CHECKABLE_ELEMENT_CLASSES } from "./checkable-elements";
import { CHOICE_ELEMENT_CLASSES } from "./choice-elements";
import { DATE_FIELD_ELEMENT_CLASSES } from "./date-field-element";
import { DATE_PICKER_ELEMENT_CLASSES } from "./date-picker-element";
import { DROP_ZONE_ELEMENT_CLASSES } from "./drop-zone-element";
import { FORM_ELEMENT_CLASSES } from "./form-element";
import { SELECT_ELEMENT_CLASSES } from "./select-elements";
import { TEXT_FIELD_ELEMENT_CLASSES } from "./text-field-elements";

/** Every form tag: the form, the text-like fields, the dates, the selects, the checkable controls, the choice list and the drop zone. */
export const FORM_ELEMENT_FAMILY: readonly (typeof PosElement)[] = [
  ...FORM_ELEMENT_CLASSES,
  ...TEXT_FIELD_ELEMENT_CLASSES,
  ...DATE_FIELD_ELEMENT_CLASSES,
  ...DATE_PICKER_ELEMENT_CLASSES,
  ...SELECT_ELEMENT_CLASSES,
  ...CHECKABLE_ELEMENT_CLASSES,
  ...CHOICE_ELEMENT_CLASSES,
  ...DROP_ZONE_ELEMENT_CLASSES,
];
