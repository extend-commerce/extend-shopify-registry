import { SButtonElement } from "./button-element";
import { SClickableElement } from "./clickable-element";
import { SBadgeElement, SBannerElement, SSpinnerElement } from "./feedback-elements";
import { SChoiceElement, SChoiceListElement } from "./form-choice-elements";
import { SDatePickerElement } from "./form-date-picker-element";
import { SNumberFieldElement } from "./form-number-field-element";
import { SDateFieldElement, STimeFieldElement } from "./form-picker-field-elements";
import { SSwitchElement } from "./form-switch-element";
import { SEmailFieldElement, SSearchFieldElement, STextAreaElement, STextFieldElement } from "./form-text-elements";
import { SDateSpinnerElement, STimePickerElement } from "./form-wheel-picker-elements";
import { SIconElement } from "./icon-element";
import { SBoxElement, SDividerElement, SScrollBoxElement, SStackElement } from "./layout-box-elements";
import { SEmptyStateElement, SPageElement, SPosBlockElement, SSectionElement } from "./layout-container-elements";
import { SPosListElement } from "./layout-pos-list-element";
import { STabElement, STabListElement, STabPanelElement, STabsElement } from "./layout-tabs-elements";
import { SHeadingElement, STextElement } from "./layout-text-elements";
import { SLinkElement } from "./link-element";
import { SEmbedElement, SImageElement, SQrCodeElement } from "./media-elements";
import { SModalElement } from "./modal-element";
import type { PosElement } from "./pos-element";
import { STileElement } from "./tile-element";

/** Every POS element the previewer draws. A new element joins this list. */
export const POS_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SBadgeElement,
  SBannerElement,
  SBoxElement,
  SButtonElement,
  SChoiceElement,
  SChoiceListElement,
  SClickableElement,
  SDateFieldElement,
  SDatePickerElement,
  SDateSpinnerElement,
  SDividerElement,
  SEmailFieldElement,
  SEmbedElement,
  SEmptyStateElement,
  SHeadingElement,
  SIconElement,
  SImageElement,
  SLinkElement,
  SModalElement,
  SNumberFieldElement,
  SPageElement,
  SPosBlockElement,
  SPosListElement,
  SQrCodeElement,
  SScrollBoxElement,
  SSearchFieldElement,
  SSectionElement,
  SSpinnerElement,
  SStackElement,
  SSwitchElement,
  STabElement,
  STabListElement,
  STabPanelElement,
  STabsElement,
  STextAreaElement,
  STextElement,
  STextFieldElement,
  STileElement,
  STimeFieldElement,
  STimePickerElement,
];

export function definePosElements(): void {
  for (const elementClass of POS_ELEMENT_CLASSES) elementClass.define();
}
