import { SButtonElement } from "./button-element";
import { SClickableElement } from "./clickable-element";
import { SBadgeElement, SBannerElement, SSpinnerElement } from "./feedback-elements";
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

/** Every POS element the previewer draws. A new element joins this list and leaves `PENDING_TAGS`. */
export const POS_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SBadgeElement,
  SBannerElement,
  SBoxElement,
  SButtonElement,
  SClickableElement,
  SDividerElement,
  SEmbedElement,
  SEmptyStateElement,
  SHeadingElement,
  SIconElement,
  SImageElement,
  SLinkElement,
  SModalElement,
  SPageElement,
  SPosBlockElement,
  SPosListElement,
  SQrCodeElement,
  SScrollBoxElement,
  SSectionElement,
  SSpinnerElement,
  SStackElement,
  STabElement,
  STabListElement,
  STabPanelElement,
  STabsElement,
  STextElement,
  STileElement,
];

export function definePosElements(): void {
  for (const elementClass of POS_ELEMENT_CLASSES) elementClass.define();
}
