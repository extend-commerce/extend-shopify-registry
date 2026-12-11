import { CARD_SURFACE_DECLARATIONS } from "./card-surface";
import { COMMAND_EVENT, readCommand } from "./command-target";
import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

const MODAL_LAYER = "1000";
const DEFAULT_ACTION_LABEL = "OK";

const MODAL_STYLES = `
  :host { display: none; position: fixed; inset: 0; z-index: ${MODAL_LAYER}; font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); color: var(--pos-color-text); }
  :host([data-open]) { display: block; }
  .scrim { position: absolute; inset: 0; background: var(--pos-color-scrim); }
  .frame { position: absolute; inset: 0; display: grid; place-items: center; padding: var(--pos-space-base); pointer-events: none; }
  .card { position: relative; display: flex; flex-direction: column; box-sizing: border-box; inline-size: var(--pos-size-modal-width); max-inline-size: 100%; max-block-size: 100%; overflow: hidden; border-radius: var(--pos-radius-card); ${CARD_SURFACE_DECLARATIONS.join("; ")}; pointer-events: auto; }
  .bar { flex-shrink: 0; block-size: var(--pos-size-modal-bar); background: var(--tone-bar, var(--pos-color-accent-border)); }
  .content { flex: 1; min-block-size: 0; overflow: auto; padding: var(--pos-size-modal-padding); text-align: center; }
  .title { margin: 0; font-size: var(--pos-font-size-modal-title); font-weight: var(--pos-font-weight-medium); line-height: var(--pos-font-line-height); }
  .body { margin-block-start: var(--pos-space-small-200); color: var(--pos-color-text-secondary); }
  .actions { display: flex; flex-direction: column; flex-shrink: 0; border-block-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .primary, .secondary { display: flex; flex-direction: column; }
  .secondary ::slotted(*) { border-block-start: var(--pos-size-divider) solid var(--pos-color-border); }
  .default-action { min-block-size: var(--pos-size-modal-action-height); margin: 0; padding: 0 var(--pos-space-base); border: 0; background: none; color: var(--pos-color-link); font: inherit; font-weight: var(--pos-font-weight-medium); cursor: pointer; }
`;

const TONE_BAR_VARIABLES: Readonly<Record<string, string>> = {
  critical: "--pos-color-critical-text",
  warning: "--pos-color-warning-text",
  caution: "--pos-color-caution-text",
  neutral: "--pos-color-modal-bar-neutral",
};

/** The modal takes its tone from its primary action, and shows an info tone when it has none. */
function readModalTone(primaryAction: Element | undefined): string {
  const tone = primaryAction ? Reflect.get(primaryAction, "tone") : undefined;
  return typeof tone === "string" ? tone : "auto";
}

/**
 * An alert-style overlay. It opens and closes through `show()`, `hide()` and `toggle()`, which a button reaches
 * with `command` and `commandFor`, as a `command` event. A button in an action slot does not close it by itself, as the docs say.
 * Without a primary action it shows the default OK button, which closes it.
 */
export class SModalElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-modal",
    props: { ...ID_PROP, heading: { type: "string" } },
    events: ["hide", "show"],
    slots: ["primary-action", "secondary-actions"],
  };

  static readonly styles = MODAL_STYLES;

  get isOpen(): boolean {
    return this.hasAttribute("data-open");
  }

  show(): void {
    if (this.isOpen) return;
    this.setAttribute("data-open", "");
    this.dispatchEvent(new CustomEvent("show"));
  }

  hide(): void {
    if (!this.isOpen) return;
    this.removeAttribute("data-open");
    this.dispatchEvent(new CustomEvent("hide"));
  }

  toggle(): void {
    if (this.isOpen) this.hide();
    else this.show();
  }

  private runCommand(command: string | undefined): void {
    if (command === "--show") this.show();
    else if (command === "--hide") this.hide();
    else if (command === "--toggle" || command === "--auto") this.toggle();
  }

  protected buildContent(root: ShadowRoot): void {
    this.addEventListener(COMMAND_EVENT, (event) => this.runCommand(readCommand(event)));
    const primarySlot = createSlot("primary-action");
    const secondarySlot = createSlot("secondary-actions");
    for (const slot of [primarySlot, secondarySlot]) slot.addEventListener("slotchange", () => this.requestUpdate());
    const defaultAction = createElementWith("button", "default-action");
    defaultAction.setAttribute("type", "button");
    defaultAction.textContent = DEFAULT_ACTION_LABEL;
    defaultAction.addEventListener("click", () => this.hide());
    const card = createElementWith(
      "div",
      "card",
      createElementWith("div", "bar"),
      createElementWith("div", "content", createElementWith("h2", "title"), createElementWith("div", "body", createSlot())),
      createElementWith("div", "actions", createElementWith("div", "primary", primarySlot, defaultAction), createElementWith("div", "secondary", secondarySlot)),
    );
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    root.append(createElementWith("div", "scrim"), createElementWith("div", "frame", card));
  }

  protected renderContent(root: ShadowRoot): void {
    const heading = this.getPropValue("heading");
    const title = queryRequired(root, ".title");
    title.textContent = typeof heading === "string" ? heading : "";
    title.hidden = typeof heading !== "string";
    const primaryAction = this.querySelector(":scope > [slot=primary-action]") ?? undefined;
    queryRequired(root, ".default-action").hidden = hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=primary-action]"));
    const barVariable = TONE_BAR_VARIABLES[readModalTone(primaryAction)];
    const bar = queryRequired(root, ".bar");
    if (barVariable) bar.style.setProperty("--tone-bar", `var(${barVariable})`);
    else bar.style.removeProperty("--tone-bar");
  }
}
