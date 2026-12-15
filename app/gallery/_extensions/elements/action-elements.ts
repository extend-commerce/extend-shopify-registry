import { runCommand } from "../../_pos/elements/command-target";
import { PosElement } from "../../_pos/elements/pos-element";
import { isOn, readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { BUTTON_SPEC, CLICKABLE_SPEC, LINK_SPEC, PRESS_BUTTON_SPEC } from "./element-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { describeLayout } from "./layout-style";

const CONTROL_STYLES = `
  .control { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; margin: 0; border: 0; background: none; color: inherit; font: inherit; text-align: center; text-decoration: none; cursor: pointer; }
  .control:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-state-focus-width); }
  .spinner { display: none; inline-size: var(--ext-size-spinner-small); block-size: var(--ext-size-spinner-small); border: var(--ext-size-border-base) solid var(--ext-color-spinner-track); border-block-start-color: currentColor; border-radius: var(--ext-radius-max); animation: ext-spin var(--ext-motion-spin) linear infinite; }
  :host([data-loading]) .spinner { display: inline-block; }
  :host([data-loading]) .label { visibility: hidden; }
  @keyframes ext-spin { to { transform: rotate(360deg); } }
`;

const BUTTON_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-block; }
  ${CONTROL_STYLES}
  .control { min-block-size: var(--ext-size-button-height); padding-inline: var(--ext-space-base); border: var(--ext-size-button-border) solid transparent; border-radius: var(--ext-radius-button); font-weight: var(--ext-font-weight-strong); }
  :host([data-variant="primary"]) .control { background: var(--ext-color-action); color: var(--ext-color-on-action); }
  :host([data-variant="secondary"]) .control { background: var(--ext-color-button-secondary-fill); border-color: var(--ext-color-button-secondary-border); color: var(--ext-color-link); }
  :host([data-tone="critical"][data-variant="primary"]) .control { background: var(--ext-color-critical); }
  :host([data-tone="critical"][data-variant="secondary"]) .control { color: var(--ext-color-critical); }
  :host([data-tone="neutral"][data-variant="primary"]) .control { background: var(--ext-color-text); }
  :host([data-disabled]) { opacity: var(--ext-state-disabled-opacity); }
`;

/**
 * Shopify says `auto` is "determined by the button's context" and does not say how. The images show the Cancel in a
 * modal's secondary-actions slot drawn as a secondary button, so that slot resolves to secondary. Every other
 * place keeps drawing `auto` as primary, which is a guess.
 */
export function resolveVariant(variant: unknown, slot: string | null): "primary" | "secondary" {
  if (variant === "secondary") return "secondary";
  if (variant === "primary") return "primary";
  return slot === "secondary-actions" ? "secondary" : "primary";
}

function submitClosestForm(source: HTMLElement): void {
  const form = source.closest("form, s-form");
  if (form instanceof HTMLFormElement) {
    form.requestSubmit();
    return;
  }
  form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

export class SButtonElement extends ExtensionElement {
  static readonly spec = BUTTON_SPEC;
  static readonly styles = BUTTON_STYLES;

  protected buildBody(root: ShadowRoot): void {
    const control = createElementWith("button", "control", createElementWith("span", "label", createSlot()), createElementWith("span", "spinner"));
    control.setAttribute("type", "button");
    root.append(control);
    this.addEventListener("click", (event) => this.activate(event));
  }

  protected describeHost(): string[] {
    const inline = this.getPropValue("inlineSize");
    const width = inline === "fill" ? "100%" : "fit-content";
    return [`inline-size: ${width}`];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const variant = this.getPropValue("variant");
    const tone = this.getPropValue("tone");
    const disabled = isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"));
    this.dataset.variant = resolveVariant(variant, this.getAttribute("slot"));
    this.dataset.tone = tone === "critical" || tone === "neutral" ? tone : "auto";
    this.toggleAttribute("data-loading", isOn(this.getPropValue("loading")));
    this.toggleAttribute("data-disabled", disabled);
    const href = readText(this.getPropValue("href"));
    const commandFor = readText(this.getPropValue("commandFor"));
    const current = queryRequired(root, ".control");
    const useAnchor = href !== undefined && commandFor === undefined;
    if (useAnchor && current.localName !== "a") {
      const anchor = document.createElement("a");
      anchor.className = "control";
      anchor.append(...current.childNodes);
      current.replaceWith(anchor);
    }
    if (!useAnchor && current.localName !== "button") {
      const button = document.createElement("button");
      button.className = "control";
      button.append(...current.childNodes);
      current.replaceWith(button);
    }
    const control = queryRequired<HTMLButtonElement | HTMLAnchorElement>(root, ".control");
    if (control instanceof HTMLButtonElement) {
      control.type = this.getPropValue("type") === "submit" ? "submit" : "button";
      control.disabled = disabled;
    }
    control.setAttribute("aria-busy", String(isOn(this.getPropValue("loading"))));
    this.applyControl(control);
  }

  private activate(event: Event): void {
    if (isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const commandFor = readText(this.getPropValue("commandFor"));
    if (commandFor) {
      event.preventDefault();
      runCommand(this, String(this.getPropValue("command") ?? "--auto"), commandFor);
      return;
    }
    if (readText(this.getPropValue("href"))) {
      event.preventDefault();
      return;
    }
    if (this.getPropValue("type") === "submit") submitClosestForm(this);
  }
}

const CLICKABLE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; cursor: pointer; }
  ${CONTROL_STYLES}
  .control { display: flex; inline-size: 100%; block-size: 100%; }
  :host([data-disabled]) { opacity: var(--ext-state-disabled-opacity); cursor: default; }
`;

export class SClickableElement extends ExtensionElement {
  static readonly spec = CLICKABLE_SPEC;
  static readonly styles = CLICKABLE_STYLES;

  protected buildBody(root: ShadowRoot): void {
    const control = createElementWith("button", "control", createElementWith("span", "label", createSlot()), createElementWith("span", "spinner"));
    control.setAttribute("type", "button");
    root.append(control);
    control.addEventListener("focus", () => this.emit("focus"));
    control.addEventListener("blur", () => this.emit("blur"));
    this.addEventListener("click", (event) => this.activate(event));
  }

  protected describeHost(): string[] {
    const layout = describeLayout(this.getPropValues(), "clickable");
    this.rememberQueries(layout.queries);
    return [...layout.host];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const disabled = isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"));
    this.toggleAttribute("data-loading", isOn(this.getPropValue("loading")));
    this.toggleAttribute("data-disabled", disabled);
    const href = readText(this.getPropValue("href"));
    const current = queryRequired(root, ".control");
    const next = href && !readText(this.getPropValue("commandFor")) ? document.createElement("a") : document.createElement("button");
    if (current.localName !== next.localName) {
      next.className = "control";
      next.append(...current.childNodes);
      current.replaceWith(next);
      next.addEventListener("focus", () => this.emit("focus"));
      next.addEventListener("blur", () => this.emit("blur"));
    }
    const control = queryRequired<HTMLButtonElement | HTMLAnchorElement>(root, ".control");
    if (control instanceof HTMLButtonElement) {
      control.type = this.getPropValue("type") === "submit" ? "submit" : "button";
      control.disabled = disabled;
    }
    control.setAttribute("aria-busy", String(isOn(this.getPropValue("loading"))));
    if (disabled) control.setAttribute("aria-disabled", "true");
    else control.removeAttribute("aria-disabled");
    this.applyControl(control);
  }

  private activate(event: Event): void {
    if (isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const commandFor = readText(this.getPropValue("commandFor"));
    if (commandFor) {
      event.preventDefault();
      runCommand(this, String(this.getPropValue("command") ?? "--auto"), commandFor);
      return;
    }
    if (readText(this.getPropValue("href"))) {
      event.preventDefault();
      return;
    }
    if (this.getPropValue("type") === "submit") submitClosestForm(this);
  }
}

const LINK_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline; }
  .link { color: var(--ext-color-link); text-decoration: underline; cursor: pointer; }
  :host([data-tone="neutral"]) .link { color: var(--ext-color-text); }
  .link:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); outline-offset: var(--ext-state-focus-width); }
`;

export class SLinkElement extends ExtensionElement {
  static readonly spec = LINK_SPEC;
  static readonly styles = LINK_STYLES;

  protected buildBody(root: ShadowRoot): void {
    const link = createElementWith("a", "link", createSlot());
    root.append(link);
    this.addEventListener("click", (event) => this.activate(event));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const tone = this.getPropValue("tone");
    this.dataset.tone = tone === "neutral" ? "neutral" : "auto";
    this.applyControl(queryRequired(root, ".link"));
  }

  private activate(event: Event): void {
    const commandFor = readText(this.getPropValue("commandFor"));
    if (commandFor) {
      event.preventDefault();
      runCommand(this, String(this.getPropValue("command") ?? "--auto"), commandFor);
      return;
    }
    // The gallery stays on this page. The href remains on the anchor for the address the checkout would open.
    if (readText(this.getPropValue("href"))) event.preventDefault();
  }
}

const PRESS_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-block; }
  ${CONTROL_STYLES}
  .control { min-block-size: var(--ext-size-button-height); padding-inline: var(--ext-space-base); border-radius: var(--ext-radius-button); background: var(--ext-color-secondary-fill); color: var(--ext-color-text); }
  :host([aria-pressed="true"]) .control { background: var(--ext-color-action); color: var(--ext-color-on-action); }
  :host([data-disabled]) { opacity: var(--ext-state-disabled-opacity); }
`;

export class SPressButtonElement extends ExtensionElement {
  static readonly spec = PRESS_BUTTON_SPEC;
  static readonly styles = PRESS_STYLES;

  #uncontrolledPressed = false;
  #started = false;

  protected buildBody(root: ShadowRoot): void {
    const control = createElementWith("button", "control", createElementWith("span", "label", createSlot()), createElementWith("span", "spinner"));
    control.setAttribute("type", "button");
    root.append(control);
    control.addEventListener("focus", () => this.emit("focus"));
    control.addEventListener("blur", () => this.emit("blur"));
    this.addEventListener("click", (event) => this.activate(event));
  }

  protected describeHost(): string[] {
    const inline = this.getPropValue("inlineSize");
    return [`inline-size: ${inline === "fill" ? "100%" : "fit-content"}`];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    if (!this.#started) {
      this.#uncontrolledPressed = isOn(this.getPropValue("defaultPressed"));
      this.#started = true;
    }
    const pressedProp = this.getPropValue("pressed");
    const pressed = typeof pressedProp === "boolean" ? pressedProp : this.#uncontrolledPressed;
    const disabled = isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"));
    this.setAttribute("aria-pressed", String(pressed));
    this.toggleAttribute("data-loading", isOn(this.getPropValue("loading")));
    this.toggleAttribute("data-disabled", disabled);
    const control = queryRequired<HTMLButtonElement>(root, ".control");
    control.setAttribute("aria-pressed", String(pressed));
    control.disabled = disabled;
    control.setAttribute("aria-busy", String(isOn(this.getPropValue("loading"))));
    const label = readText(this.getPropValue("accessibilityLabel"));
    if (label === undefined) control.removeAttribute("aria-label");
    else control.setAttribute("aria-label", label);
    const language = readText(this.getPropValue("lang"));
    if (language === undefined) this.removeAttribute("lang");
    else this.setAttribute("lang", language);
  }

  private activate(event: Event): void {
    if (isOn(this.getPropValue("disabled")) || isOn(this.getPropValue("loading"))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (typeof this.getPropValue("pressed") === "boolean") return;
    this.#uncontrolledPressed = !this.#uncontrolledPressed;
    this.requestUpdate();
  }
}

export const ACTION_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SButtonElement, SClickableElement, SLinkElement, SPressButtonElement];
