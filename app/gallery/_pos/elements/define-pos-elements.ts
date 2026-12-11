import { SChoiceElement, SChoiceListElement } from "./form-choice-elements";
import { SDatePickerElement } from "./form-date-picker-element";
import { SNumberFieldElement } from "./form-number-field-element";
import { SDateFieldElement, STimeFieldElement } from "./form-picker-field-elements";
import { SSwitchElement } from "./form-switch-element";
import { SEmailFieldElement, SSearchFieldElement, STextAreaElement, STextFieldElement } from "./form-text-elements";
import { SDateSpinnerElement, STimePickerElement } from "./form-wheel-picker-elements";
import { SBoxElement, SDividerElement, SScrollBoxElement, SStackElement } from "./layout-box-elements";
import { SEmptyStateElement, SPageElement, SPosBlockElement, SSectionElement } from "./layout-container-elements";
import { SPosListElement } from "./layout-pos-list-element";
import { STabElement, STabListElement, STabPanelElement, STabsElement } from "./layout-tabs-elements";
import { SHeadingElement, STextElement } from "./layout-text-elements";
import type { PosElement } from "./pos-element";

/** Every POS element the previewer draws. A new element joins this list and leaves `PENDING_TAGS`. */
export const POS_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SBoxElement,
  SChoiceElement,
  SChoiceListElement,
  SDateFieldElement,
  SDatePickerElement,
  SDateSpinnerElement,
  SDividerElement,
  SEmailFieldElement,
  SEmptyStateElement,
  SHeadingElement,
  SNumberFieldElement,
  SPageElement,
  SPosBlockElement,
  SPosListElement,
  SScrollBoxElement,
  SSearchFieldElement,
  SSectionElement,
  SStackElement,
  SSwitchElement,
  STabElement,
  STabListElement,
  STabPanelElement,
  STabsElement,
  STextAreaElement,
  STextElement,
  STextFieldElement,
  STimeFieldElement,
  STimePickerElement,
];

export function definePosElements(): void {
  for (const elementClass of POS_ELEMENT_CLASSES) elementClass.define();
}
