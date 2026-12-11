import { SBoxElement, SDividerElement, SScrollBoxElement, SStackElement } from "./layout-box-elements";
import { SEmptyStateElement, SPageElement, SPosBlockElement, SSectionElement } from "./layout-container-elements";
import { SPosListElement } from "./layout-pos-list-element";
import { STabElement, STabListElement, STabPanelElement, STabsElement } from "./layout-tabs-elements";
import { SHeadingElement, STextElement } from "./layout-text-elements";
import type { PosElement } from "./pos-element";

/** Every POS element the previewer draws. A new element joins this list and leaves `PENDING_TAGS`. */
export const POS_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SBoxElement,
  SDividerElement,
  SEmptyStateElement,
  SHeadingElement,
  SPageElement,
  SPosBlockElement,
  SPosListElement,
  SScrollBoxElement,
  SSectionElement,
  SStackElement,
  STabElement,
  STabListElement,
  STabPanelElement,
  STabsElement,
  STextElement,
];

export function definePosElements(): void {
  for (const elementClass of POS_ELEMENT_CLASSES) elementClass.define();
}
