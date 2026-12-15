import { PosElement } from "../../_pos/elements/pos-element";
import { isOn, readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { CHIP_SPEC, CLICKABLE_CHIP_SPEC, CLIPBOARD_ITEM_SPEC } from "./chip-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { createPolarisIcon } from "./polaris-icon";
import { createResponsiveStyle } from "./responsive-style";

const REMOVE_LABEL = "Remove";

const CHIP_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-block; max-inline-size: 100%; vertical-align: middle; }
  .chip { display: inline-flex; align-items: center; gap: var(--ext-space-small-300); box-sizing: border-box; max-inline-size: 100%; min-block-size: var(--ext-size-chip-height); padding-inline: var(--ext-space-small-100); border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-max); background: var(--ext-color-subdued-fill); color: inherit; font: inherit; }
  .graphic { display: inline-flex; flex-shrink: 0; align-items: center; inline-size: var(--ext-size-chip-graphic); block-size: var(--ext-size-chip-graphic); }
  .graphic[hidden] { display: none; }
  .label { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

function buildChipBody(): { readonly graphic: HTMLElement; readonly label: HTMLElement; readonly graphicSlot: HTMLSlotElement } {
  const graphicSlot = createSlot("graphic");
  return { graphic: createElementWith("span", "graphic", graphicSlot), label: createElementWith("span", "label", createSlot()), graphicSlot };
}

/** A static tag with an optional graphic, usually an `s-icon`, before its text. */
export class SChipElement extends ExtensionElement {
  static readonly spec = CHIP_SPEC;
  static readonly styles = CHIP_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const { graphic, label, graphicSlot } = buildChipBody();
    graphicSlot.addEventListener("slotchange", () => this.requestUpdate());
    root.append(createResponsiveStyle(), createElementWith("span", "chip", graphic, label));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    queryRequired(root, ".graphic").hidden = this.querySelector(":scope > [slot=graphic]") === null;
  }
}

const CLICKABLE_CHIP_STYLES = `
  ${CHIP_STYLES}
  .chip:hover { background: var(--ext-color-secondary-fill); }
  .control { display: inline-flex; align-items: center; gap: var(--ext-space-small-300); min-inline-size: 0; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; }
  .control:focus-visible, .remove:focus-visible { outline: var(--ext-state-focus-width) solid var(--ext-color-action); }
  :host([data-disabled]) { opacity: var(--ext-state-disabled-opacity); }
  :host([data-disabled]) .control { cursor: default; }
  .remove { display: inline-flex; flex-shrink: 0; margin: 0; padding: 0; border: 0; border-radius: var(--ext-radius-max); background: none; color: inherit; cursor: pointer; }
  .remove svg { inline-size: var(--ext-size-chip-graphic); block-size: var(--ext-size-chip-graphic); fill: currentColor; }
  .remove[hidden] { display: none; }
`;

/**
 * A chip that can be pressed, can link, and can carry a remove button. Pressing remove fires `remove` and hides the chip,
 * and `afterhide` follows once it is hidden, whether the app or the chip hid it. An app that does not keep `hidden` in step shows it again at the next render.
 */
export class SClickableChipElement extends ExtensionElement {
  static readonly spec = CLICKABLE_CHIP_SPEC;
  static readonly styles = CLICKABLE_CHIP_STYLES;

  #afterTimer: ReturnType<typeof setTimeout> | undefined;

  static get observedAttributes(): string[] {
    return [...super.observedAttributes, "hidden"];
  }

  attributeChangedCallback(attributeName: string, previous: string | null, current: string | null): void {
    if (attributeName !== "hidden") {
      super.attributeChangedCallback(attributeName, previous, current);
      return;
    }
    clearTimeout(this.#afterTimer);
    if (current === null) return;
    this.#afterTimer = setTimeout(() => this.dispatchEvent(new Event("afterhide")), this.readMotionDelay());
  }

  protected buildContent(root: ShadowRoot): void {
    const { graphic, label, graphicSlot } = buildChipBody();
    graphicSlot.addEventListener("slotchange", () => this.requestUpdate());
    const control = createElementWith("button", "control", graphic, label);
    control.setAttribute("type", "button");
    const remove = createElementWith("button", "remove");
    remove.setAttribute("type", "button");
    remove.setAttribute("aria-label", REMOVE_LABEL);
    const icon = createPolarisIcon("x");
    if (icon) remove.append(icon);
    remove.addEventListener("click", (event) => this.requestRemoval(event));
    root.append(createResponsiveStyle(), createElementWith("span", "chip", control, remove));
    this.addEventListener("click", (event) => this.blockWhenDisabled(event));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const isDisabled = isOn(this.getPropValue("disabled"));
    this.toggleAttribute("data-disabled", isDisabled);
    queryRequired(root, ".graphic").hidden = this.querySelector(":scope > [slot=graphic]") === null;
    const remove = queryRequired<HTMLButtonElement>(root, ".remove");
    remove.hidden = !isOn(this.getPropValue("removable"));
    remove.disabled = isDisabled;
    const href = readText(this.getPropValue("href"));
    const control = queryRequired(root, ".control");
    const wantsLink = href !== undefined;
    if (wantsLink !== (control.localName === "a")) this.swapControl(control, wantsLink ? "a" : "button");
    const current = queryRequired<HTMLButtonElement | HTMLAnchorElement>(root, ".control");
    if (current instanceof HTMLAnchorElement) {
      if (href !== undefined) current.href = href;
      return;
    }
    current.disabled = isDisabled;
  }

  private swapControl(control: HTMLElement, tagName: "a" | "button"): void {
    const replacement = document.createElement(tagName);
    replacement.className = "control";
    if (tagName === "button") replacement.setAttribute("type", "button");
    replacement.append(...control.childNodes);
    control.replaceWith(replacement);
  }

  private readMotionDelay(): number {
    const milliseconds = Number.parseFloat(getComputedStyle(this).getPropertyValue("--ext-motion-fast"));
    return Number.isFinite(milliseconds) ? milliseconds : 0;
  }

  private blockWhenDisabled(event: Event): void {
    if (!isOn(this.getPropValue("disabled"))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  private requestRemoval(event: Event): void {
    event.stopPropagation();
    this.dispatchEvent(new Event("remove"));
    this.hidden = true;
  }
}

const CLIPBOARD_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: none; }
`;

/**
 * Holds text for a button to copy: `command="--copy"` with `commandFor` set to this item's id. It writes to the clipboard
 * itself and fires `copy` when that worked and `copyerror` when it did not, as when the page lacks permission.
 */
export class SClipboardItemElement extends ExtensionElement {
  static readonly spec = CLIPBOARD_ITEM_SPEC;
  static readonly styles = CLIPBOARD_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle());
  }

  /** Called by `runCommand` when a button with `--copy` points at this item. */
  copyToClipboard(): Promise<void> {
    const text = readText(this.getPropValue("text")) ?? "";
    return this.writeText(text).then(
      () => {
        this.dispatchEvent(new Event("copy"));
      },
      () => {
        this.dispatchEvent(new Event("copyerror"));
      },
    );
  }

  private writeText(text: string): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.clipboard) return Promise.reject(new Error("The clipboard is not available here."));
    return navigator.clipboard.writeText(text);
  }
}

export const CHIP_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SChipElement, SClickableChipElement, SClipboardItemElement];
