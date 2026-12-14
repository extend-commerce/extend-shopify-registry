import { PosElement } from "../../_pos/elements/pos-element";
import { isOn, readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { BADGE_ICON_PATHS } from "./badge-icons";
import { BADGE_SPEC, BANNER_SPEC, PROGRESS_SPEC, SKELETON_PARAGRAPH_SPEC, SPINNER_SPEC } from "./element-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";

const BANNER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; border-radius: var(--ext-radius-banner); border: var(--ext-size-border-base) solid var(--ext-color-banner-border); background: var(--ext-color-banner-fill); }
  :host([data-tone="success"]) { background: var(--ext-color-success-fill); color: var(--ext-color-success-text); }
  :host([data-tone="warning"]) { background: var(--ext-color-warning-fill); color: var(--ext-color-warning-text); }
  :host([data-tone="critical"]) { background: var(--ext-color-critical-fill); color: var(--ext-color-critical-text); }
  .banner { padding: var(--ext-space-base); }
  .row { display: flex; align-items: center; gap: var(--ext-space-small); }
  .heading { font-weight: var(--ext-font-weight-strong); }
  .chrome { display: inline-flex; gap: var(--ext-space-small); margin-inline-start: auto; }
  button { margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
`;

export class SBannerElement extends ExtensionElement {
  static readonly spec = BANNER_SPEC;
  static readonly styles = BANNER_STYLES;

  #expanded = false;

  protected buildContent(root: ShadowRoot): void {
    const toggle = createElementWith("button", "toggle", document.createTextNode("Show"));
    toggle.setAttribute("type", "button");
    const dismiss = createElementWith("button", "dismiss", document.createTextNode("Dismiss"));
    dismiss.setAttribute("type", "button");
    root.append(
      createElementWith(
        "div",
        "banner",
        createElementWith("div", "row", createElementWith("div", "heading"), createElementWith("div", "chrome", toggle, dismiss)),
        createElementWith("div", "body", createSlot()),
      ),
    );
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
    toggle.addEventListener("click", () => {
      this.#expanded = !this.#expanded;
      this.requestUpdate();
    });
    dismiss.addEventListener("click", () => this.dismiss());
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const tone = this.getPropValue("tone");
    const named = tone === "success" || tone === "warning" || tone === "critical" ? tone : "info";
    this.dataset.tone = named;
    this.setAttribute("role", named === "critical" ? "alert" : "status");
    const heading = readText(this.getPropValue("heading"));
    const headingElement = queryRequired(root, ".heading");
    headingElement.textContent = heading ?? "";
    headingElement.hidden = heading === undefined;
    const collapsible = isOn(this.getPropValue("collapsible"));
    const toggle = queryRequired<HTMLButtonElement>(root, ".toggle");
    toggle.hidden = !collapsible;
    toggle.textContent = this.#expanded ? "Hide" : "Show";
    toggle.setAttribute("aria-expanded", String(this.#expanded));
    queryRequired(root, ".body").hidden = collapsible && !this.#expanded;
    queryRequired(root, ".dismiss").hidden = !isOn(this.getPropValue("dismissible"));
  }

  private dismiss(): void {
    if (!isOn(this.getPropValue("dismissible"))) return;
    this.emit("dismiss");
    this.hidden = true;
    // The approximate preview has no hide animation, so afterhide follows dismiss immediately.
    this.emit("afterhide");
  }
}

const BADGE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-flex; align-items: center; gap: var(--ext-space-small-500); box-sizing: border-box; padding-inline: var(--ext-space-small-200); border-radius: var(--ext-radius-max); font-size: var(--ext-font-size-small); font-weight: var(--ext-font-weight-strong); line-height: 1; background: var(--ext-color-neutral-fill); color: var(--ext-color-neutral-text); }
  :host([data-tone="critical"]) { background: var(--ext-color-critical-fill); color: var(--ext-color-critical-text); }
  :host([data-color="subdued"]) { color: var(--ext-color-text-subdued); }
  :host([data-size="small-100"]) { min-block-size: var(--ext-size-badge-small-100); }
  :host([data-size="small"]) { min-block-size: var(--ext-size-badge-small); }
  :host([data-size="base"]) { min-block-size: var(--ext-size-badge-base); }
  :host([data-icon-end]) { flex-direction: row-reverse; }
  .icon { display: inline-flex; inline-size: var(--ext-size-badge-icon); block-size: var(--ext-size-badge-icon); }
  .icon svg { inline-size: 100%; block-size: 100%; fill: currentColor; }
  .fallback { font-size: var(--ext-font-size-small); }
`;

export class SBadgeElement extends ExtensionElement {
  static readonly spec = BADGE_SPEC;
  static readonly styles = BADGE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createElementWith("span", "icon"), createElementWith("span", "label", createSlot()));
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const tone = this.getPropValue("tone");
    const size = this.getPropValue("size");
    this.dataset.tone = tone === "critical" ? "critical" : "neutral";
    this.dataset.color = this.getPropValue("color") === "subdued" ? "subdued" : "base";
    this.dataset.size = size === "small-100" || size === "small" ? size : "base";
    this.toggleAttribute("data-icon-end", this.getPropValue("iconPosition") === "end");
    const icon = queryRequired(root, ".icon");
    const name = readText(this.getPropValue("icon"));
    icon.replaceChildren();
    if (name === undefined) {
      icon.hidden = true;
      return;
    }
    icon.hidden = false;
    icon.dataset.icon = name;
    const paths = BADGE_ICON_PATHS[name];
    if (paths) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 20 20");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = paths;
      icon.append(svg);
      return;
    }
    // These checkout names are not in Polaris's icon set, so the name is shown instead of a different picture.
    const fallback = document.createElement("span");
    fallback.className = "fallback";
    fallback.textContent = name;
    icon.append(fallback);
  }
}

const SPINNER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-block; border: var(--ext-size-border-base) solid var(--ext-color-spinner-track); border-block-start-color: var(--ext-color-action); border-radius: var(--ext-radius-max); animation: ext-spin var(--ext-motion-spin) linear infinite; }
  :host([data-size="small-100"]) { inline-size: var(--ext-size-spinner-small-100); block-size: var(--ext-size-spinner-small-100); }
  :host([data-size="small"]) { inline-size: var(--ext-size-spinner-small); block-size: var(--ext-size-spinner-small); }
  :host([data-size="base"]) { inline-size: var(--ext-size-spinner-base); block-size: var(--ext-size-spinner-base); }
  :host([data-size="large"]) { inline-size: var(--ext-size-spinner-large); block-size: var(--ext-size-spinner-large); }
  :host([data-size="large-100"]) { inline-size: var(--ext-size-spinner-large-100); block-size: var(--ext-size-spinner-large-100); }
  @keyframes ext-spin { to { transform: rotate(360deg); } }
`;

export class SSpinnerElement extends ExtensionElement {
  static readonly spec = SPINNER_SPEC;
  static readonly styles = SPINNER_STYLES;

  protected renderContent(): void {
    const size = this.getPropValue("size");
    const known = size === "small-100" || size === "small" || size === "large" || size === "large-100" ? size : "base";
    this.dataset.size = known;
    this.setAttribute("role", "status");
    const label = readText(this.getPropValue("accessibilityLabel"));
    if (label === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", label);
  }
}

const PROGRESS_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  progress { inline-size: 100%; block-size: var(--ext-size-progress); accent-color: var(--ext-color-action); }
  :host([data-tone="critical"]) progress { accent-color: var(--ext-color-critical); }
`;

export class SProgressElement extends ExtensionElement {
  static readonly spec = PROGRESS_SPEC;
  static readonly styles = PROGRESS_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(document.createElement("progress"));
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.dataset.tone = this.getPropValue("tone") === "critical" ? "critical" : "auto";
    const progress = queryRequired<HTMLProgressElement>(root, "progress");
    const max = this.getPropValue("max");
    const value = this.getPropValue("value");
    progress.max = typeof max === "number" && max > 0 ? max : 1;
    if (typeof value === "number") progress.value = value;
    else progress.removeAttribute("value");
  }
}

const SKELETON_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; position: relative; min-block-size: var(--ext-size-skeleton-line); }
  .ghost { visibility: hidden; }
  .bone { position: absolute; inset: 0; border-radius: var(--ext-radius-small); background: linear-gradient(90deg, var(--ext-color-skeleton), var(--ext-color-surface), var(--ext-color-skeleton)); background-size: 200% 100%; animation: ext-shimmer var(--ext-motion-loading) linear infinite; }
  @keyframes ext-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
`;

export class SSkeletonParagraphElement extends ExtensionElement {
  static readonly spec = SKELETON_PARAGRAPH_SPEC;
  static readonly styles = SKELETON_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createElementWith("span", "ghost"), createElementWith("span", "bone"));
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    queryRequired(root, ".ghost").textContent = readText(this.getPropValue("content")) ?? "";
  }
}

export const FEEDBACK_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SBadgeElement, SBannerElement, SProgressElement, SSkeletonParagraphElement, SSpinnerElement];
