import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { AVATAR_SPEC } from "./media-specs";
import { BUTTON_GROUP_SPEC } from "./overlay-specs";
import { createResponsiveStyle } from "./responsive-style";

const AVATAR_SIZES = ["small-200", "small", "base", "large", "large-200"] as const;
const INITIALS_LENGTH = 2;

const AVATAR_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-block; flex-shrink: 0; vertical-align: middle; inline-size: var(--ext-size-avatar-base); block-size: var(--ext-size-avatar-base); }
  ${AVATAR_SIZES.map((size) => `:host([data-size="${size}"]) { inline-size: var(--ext-size-avatar-${size}); block-size: var(--ext-size-avatar-${size}); }`).join("\n  ")}
  .avatar { display: grid; place-items: center; box-sizing: border-box; inline-size: 100%; block-size: 100%; overflow: hidden; border-radius: var(--ext-radius-max); background: var(--ext-color-avatar-fill); color: var(--ext-color-text); font-weight: var(--ext-font-weight-strong); line-height: 1; }
  .picture { inline-size: 100%; block-size: 100%; object-fit: cover; }
  [hidden] { display: none; }
`;

/** A round picture of a person, or their initials while there is no picture, while it loads and when it fails. */
export class SAvatarElement extends ExtensionElement {
  static readonly spec = AVATAR_SPEC;
  static readonly styles = AVATAR_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const picture = document.createElement("img");
    picture.className = "picture";
    picture.hidden = true;
    picture.addEventListener("load", () => this.showPicture(true, "load"));
    picture.addEventListener("error", () => this.showPicture(false, "error"));
    root.append(createResponsiveStyle(), createElementWith("span", "avatar", picture, createElementWith("span", "initials")));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const size = this.getPropValue("size");
    this.dataset.size = typeof size === "string" ? size : "base";
    const alt = readText(this.getPropValue("alt"));
    this.setAttribute("role", "img");
    if (alt === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", alt);
    queryRequired(root, ".initials").textContent = (readText(this.getPropValue("initials")) ?? "").slice(0, INITIALS_LENGTH).toUpperCase();
    const picture = queryRequired<HTMLImageElement>(root, ".picture");
    const source = readText(this.getPropValue("src"));
    if (source === undefined) {
      picture.removeAttribute("src");
      this.showPicture(false);
      return;
    }
    if (picture.getAttribute("src") === source) return;
    this.showPicture(false);
    picture.setAttribute("src", source);
  }

  private showPicture(isLoaded: boolean, eventName?: "load" | "error"): void {
    const root = this.shadowRoot;
    if (!root) return;
    queryRequired(root, ".picture").hidden = !isLoaded;
    queryRequired(root, ".initials").hidden = isLoaded;
    if (eventName) this.dispatchEvent(new Event(eventName));
  }
}

const BUTTON_GROUP_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .group { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ext-space-small); }
`;

/** A row of buttons: the secondary actions first, then the primary action. Their order is a guess, because the package types do not say. */
export class SButtonGroupElement extends ExtensionElement {
  static readonly spec = BUTTON_GROUP_SPEC;
  static readonly styles = BUTTON_GROUP_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle(), createElementWith("div", "group", createSlot("secondary-actions"), createSlot("primary-action"), createSlot()));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "group");
  }
}

export const ACCOUNT_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SAvatarElement, SButtonGroupElement];
