import { createButton, createElementWith, queryRequired } from "./form-dom";
import { PosElement } from "./pos-element";

/** Fired by a picker when the user presses OK or CANCEL. A field that embeds the picker closes its popover on it. */
export const PICKER_DISMISS_EVENT = "polish-picker-dismiss";

export type PickerOutcome = "ok" | "cancel";

const COMMAND_EVENT = "command";

export const PICKER_CARD_STYLES = `
  :host { display: none; position: fixed; inset: 0; z-index: 10; box-sizing: border-box; inline-size: var(--pos-size-picker-card-width); block-size: fit-content; font-family: var(--pos-font-family); color: var(--pos-color-text); line-height: var(--pos-font-line-height); }
  :host([data-open]) { display: block; }
  :host([data-embedded]) { position: static; inset: auto; }
  .card { box-sizing: border-box; padding-inline: var(--pos-size-picker-card-padding-inline); padding-block-end: var(--pos-size-picker-bottom-padding); border-radius: var(--pos-radius-picker-card); background: var(--pos-color-surface); box-shadow: 0 0 var(--pos-space-large-100) var(--pos-color-shadow); }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: var(--pos-size-picker-actions-gap); min-block-size: var(--pos-size-picker-actions-height); padding-inline-end: var(--pos-space-small); }
  .action { padding: 0; border: 0; background: none; font: inherit; font-size: var(--pos-font-size-picker-action); font-weight: var(--pos-font-weight-strong); color: var(--pos-color-link); cursor: pointer; }
`;

/**
 * What the date picker, the date spinner and the time picker share: a card that is hidden until a `--show` command
 * or `show()` reveals it, with CANCEL and OK. The card is centred in its containing block with `position: fixed`,
 * so a page can place it by giving a parent a `transform`. A field that embeds a picker marks it `data-embedded`.
 */
export abstract class PickerBase extends PosElement {
  static readonly styles: string = PICKER_CARD_STYLES;

  #valueAtOpen = "";

  /** Whether a pick fires `change` at once (date picker, time picker) or only when OK confirms it (date spinner). */
  protected abstract isChangeOnSelection(): boolean;
  protected abstract buildBody(): HTMLElement;
  protected abstract renderBody(root: ShadowRoot): void;
  /** Runs when the card opens, so the body can show the month or the wheels that match the value. */
  protected prepareToOpen(): void {}

  protected buildContent(root: ShadowRoot): void {
    const cancel = createButton("action cancel", "Cancel", "CANCEL");
    const confirm = createButton("action ok", "OK", "OK");
    cancel.addEventListener("click", () => this.dismiss("cancel"));
    confirm.addEventListener("click", () => this.dismiss("ok"));
    root.append(createElementWith("div", "card", this.buildBody(), createElementWith("div", "actions", cancel, confirm)));
    this.addEventListener(COMMAND_EVENT, (event) => this.#runCommand(Reflect.get(event, "command")));
  }

  protected describeHost(): string[] {
    // The page's own reset sets margin to zero on every element, which would undo the centring.
    return this.hasAttribute("data-embedded") ? [] : ["margin: auto"];
  }

  protected renderContent(root: ShadowRoot): void {
    this.renderBody(root);
    queryRequired(root, ".card").setAttribute("role", "dialog");
  }

  readValue(): string {
    return String(this.getPropValue("value"));
  }

  /** Sets the value without firing events, for a field that embeds the picker. */
  setValue(value: string): void {
    this.setPropValue("value", value);
  }

  isOpen(): boolean {
    return this.hasAttribute("data-open");
  }

  show(): void {
    if (this.isOpen()) return;
    this.#valueAtOpen = this.readValue();
    this.prepareToOpen();
    this.setAttribute("data-open", "");
    this.requestUpdate();
    this.dispatchEvent(new Event("focus"));
  }

  /** Closes the card. CANCEL puts the value from when the card opened back. */
  dismiss(outcome: PickerOutcome): void {
    if (!this.isOpen()) return;
    if (outcome === "cancel" && this.readValue() !== this.#valueAtOpen) {
      this.setPropValue("value", this.#valueAtOpen);
      this.emit("input");
      if (this.isChangeOnSelection()) this.emit("change");
    }
    if (outcome === "ok" && !this.isChangeOnSelection() && this.readValue() !== this.#valueAtOpen) this.emit("change");
    this.removeAttribute("data-open");
    this.dispatchEvent(new Event("blur"));
    this.emit(PICKER_DISMISS_EVENT, outcome);
  }

  /** A pick by the user: stores the value and fires `input`, then `change` when the picker does that on selection. */
  protected select(value: string): void {
    const previous = this.readValue();
    this.setPropValue("value", value);
    this.emit("input");
    if (this.isChangeOnSelection() && value !== previous) this.emit("change");
  }

  #runCommand(command: unknown): void {
    if (command === "--show") this.show();
    else if (command === "--hide") this.dismiss("ok");
    else if (command === "--toggle" || command === "--auto") {
      if (this.isOpen()) this.dismiss("ok");
      else this.show();
    }
  }
}
