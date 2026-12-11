import { runCommand } from "./command-target";
import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { isOn, readText } from "./prop-readers";
import { createElementWith, createSlot, queryRequired } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

export type ButtonLook = "primary" | "secondary" | "text" | "banner" | "modal";

// Shopify's examples put an s-button in these slots, and its images draw it as plain text there.
const TEXT_ACTION_PARENTS = ["s-section", "s-pos-block", "s-page"];

const TONE_COLOR_VARIABLES: Readonly<Record<string, string>> = {
  critical: "--pos-color-button-critical",
  warning: "--pos-color-button-warning",
  caution: "--pos-color-button-caution",
};

const LOADING_DOT_COUNT = 3;

const BUTTON_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); font-weight: var(--pos-font-weight-medium); line-height: var(--pos-font-line-height); }
  :host([data-look="text"]), :host([data-look="banner"]) { display: inline-block; }
  .control { position: relative; display: flex; align-items: center; justify-content: center; box-sizing: border-box; inline-size: 100%; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: center; cursor: pointer; appearance: none; }
  .control:focus-visible { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: var(--pos-state-focus-width); }
  .control:active { opacity: var(--pos-state-pressed-opacity); }
  :host([data-look="primary"]) .control, :host([data-look="secondary"]) .control { min-block-size: var(--pos-size-button-height); padding-inline: var(--pos-space-base); border-radius: var(--pos-radius-button); border: var(--pos-size-button-border) solid transparent; }
  :host([data-look="primary"]) .control { background: var(--tone-color, var(--pos-color-action)); border-color: var(--tone-color, var(--pos-color-action-border)); color: var(--pos-color-on-action); }
  :host([data-look="secondary"]) .control { background: var(--pos-color-secondary-fill); color: var(--tone-color, var(--pos-color-link)); }
  :host([data-look="text"]) .control { inline-size: auto; color: var(--tone-color, var(--pos-color-link)); }
  :host([data-look="banner"]) .control { inline-size: auto; color: var(--pos-color-text); font-size: var(--pos-font-size-small); font-weight: var(--pos-font-weight-regular); text-decoration: underline; }
  :host([data-look="modal"]) .control { min-block-size: var(--pos-size-modal-action-height); padding-inline: var(--pos-space-base); color: var(--tone-color, var(--pos-color-link)); }
  .label { display: block; }
  .dots { display: none; position: absolute; gap: var(--pos-space-small-100); }
  .dots i { inline-size: var(--pos-space-small-100); block-size: var(--pos-space-small-100); border-radius: var(--pos-radius-pill); background: currentColor; animation: pulse var(--pos-motion-loading-duration) ease-in-out infinite; }
  .dots i:nth-child(2) { animation-delay: calc(var(--pos-motion-loading-duration) / 6); }
  .dots i:nth-child(3) { animation-delay: calc(var(--pos-motion-loading-duration) / 3); }
  :host([data-loading]) .dots { display: inline-flex; }
  :host([data-loading]) .label { visibility: hidden; }
  @keyframes pulse { 0%, 80%, 100% { opacity: var(--pos-state-disabled-opacity); } 40% { opacity: 1; } }
`;

/** How a button is drawn depends on the slot it sits in, as Shopify's images show. */
export function readButtonLook(button: HTMLElement, variant: unknown): ButtonLook {
  const parent = button.parentElement?.localName;
  const slot = button.slot;
  if (slot === "secondary-actions" && parent !== undefined && TEXT_ACTION_PARENTS.includes(parent)) return "text";
  if (slot === "primary-action" && parent === "s-banner") return "banner";
  if (parent === "s-modal" && (slot === "primary-action" || slot === "secondary-actions")) return "modal";
  if (variant === "primary" || variant === "secondary") return variant;
  return slot === "primary-action" && parent === "s-empty-state" ? "primary" : "secondary";
}

export class SButtonElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-button",
    props: {
      ...ID_PROP,
      command: { type: "keyword", values: ["--auto", "--hide", "--show", "--toggle"], default: "--auto" },
      commandFor: { type: "string" },
      disabled: { type: "boolean" },
      loading: { type: "boolean" },
      tone: { type: "keyword", values: ["auto", "caution", "critical", "neutral", "warning"], default: "auto" },
      variant: { type: "keyword", values: ["auto", "primary", "secondary"], default: "auto" },
    },
    events: ["click"],
    slots: [],
  };

  static readonly styles = BUTTON_STYLES;

  static get observedAttributes(): string[] {
    return [...super.observedAttributes, "slot"];
  }

  attributeChangedCallback(attributeName: string, previous: string | null, current: string | null): void {
    if (attributeName === "slot") this.requestUpdate();
    else super.attributeChangedCallback(attributeName, previous, current);
  }

  protected buildContent(root: ShadowRoot): void {
    const dots = createElementWith("span", "dots", ...Array.from({ length: LOADING_DOT_COUNT }, () => document.createElement("i")));
    const control = createElementWith("button", "control", createElementWith("span", "label", createSlot()), dots);
    control.setAttribute("type", "button");
    root.append(control);
    this.addEventListener("click", (event) => this.activate(event));
  }

  protected describeHost(): string[] {
    const { tone, disabled } = this.getPropValues();
    const toneVariable = TONE_COLOR_VARIABLES[String(tone)];
    return [
      ...(toneVariable ? [`--tone-color: var(${toneVariable})`] : []),
      ...(isOn(disabled) ? ["opacity: var(--pos-state-disabled-opacity)", "pointer-events: none"] : []),
    ];
  }

  protected renderContent(root: ShadowRoot): void {
    const { variant, disabled, loading } = this.getPropValues();
    this.dataset.look = readButtonLook(this, variant);
    this.toggleAttribute("data-loading", isOn(loading));
    const control = queryRequired<HTMLButtonElement>(root, ".control");
    control.disabled = isOn(disabled);
    control.setAttribute("aria-busy", String(isOn(loading)));
  }

  private activate(event: Event): void {
    const { disabled, loading, command, commandFor } = this.getPropValues();
    if (isOn(disabled) || isOn(loading)) {
      // A button that cannot be pressed must not reach the template's own onClick either.
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    runCommand(this, String(command), readText(commandFor));
  }
}
