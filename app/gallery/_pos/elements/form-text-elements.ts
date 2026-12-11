import type { ElementSpec } from "./element-spec";
import { createElementWith, createSlot, createButton, hasAssignedContent, queryRequired } from "./form-dom";
import { FIELD_EVENTS, DISABLED_PROP, STRING_PROP, TEXT_ENTRY_PROPS, VALUE_PROP } from "./form-specs";
import { readText, TextFieldBase, type TextControl } from "./form-text-field-base";
import { ID_PROP } from "./shared-specs";

const ACCESSORY_STYLES = ".accessory { flex-shrink: 0; display: flex; align-items: center; margin-inline-end: calc(-1 * var(--pos-space-small-300)); }";

function createInput(inputMode?: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "text";
  if (inputMode) input.inputMode = inputMode;
  return input;
}

export class STextFieldElement extends TextFieldBase {
  static readonly spec: ElementSpec = {
    tag: "s-text-field",
    props: { ...ID_PROP, ...TEXT_ENTRY_PROPS },
    events: FIELD_EVENTS,
    slots: ["accessory"],
  };

  static readonly styles = `${TextFieldBase.styles} ${ACCESSORY_STYLES}`;

  protected createControl(): TextControl {
    return createInput();
  }

  protected createTrailing(): Node[] {
    const slot = createSlot("accessory");
    slot.addEventListener("slotchange", () => this.requestUpdate());
    return [createElementWith("div", "accessory", slot)];
  }

  protected renderChrome(root: ShadowRoot): void {
    super.renderChrome(root);
    queryRequired(root, ".accessory").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=accessory]"));
  }
}

export class SEmailFieldElement extends TextFieldBase {
  static readonly spec: ElementSpec = {
    tag: "s-email-field",
    props: { ...ID_PROP, ...TEXT_ENTRY_PROPS },
    events: FIELD_EVENTS,
    slots: [],
  };

  protected createControl(): TextControl {
    const input = createInput("email");
    input.autocomplete = "email";
    return input;
  }
}

const TEXT_AREA_STYLES = `
  .frame { align-items: flex-start; min-block-size: var(--pos-size-text-area-height); padding-block: var(--pos-size-text-area-padding-block); }
  .label { color: var(--pos-color-text-area-label); }
  .control { resize: none; overflow: auto; }
`;

export class STextAreaElement extends TextFieldBase {
  static readonly spec: ElementSpec = {
    tag: "s-text-area",
    props: { ...ID_PROP, ...TEXT_ENTRY_PROPS, rows: { type: "number" } },
    events: FIELD_EVENTS,
    slots: [],
  };

  static readonly styles = `${TextFieldBase.styles} ${TEXT_AREA_STYLES}`;

  // Shopify's example text area is two rows tall by default.
  static readonly defaultRows = 2;

  protected createControl(): TextControl {
    return document.createElement("textarea");
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const rows = this.getPropValue("rows");
    queryRequired<HTMLTextAreaElement>(root, ".control").rows = typeof rows === "number" && rows >= 1 ? Math.floor(rows) : STextAreaElement.defaultRows;
  }
}

const SEARCH_STYLES = `
  :host { display: block; }
  .frame { min-block-size: var(--pos-size-search-height); padding-inline: var(--pos-size-search-padding-inline); gap: var(--pos-size-search-icon-gap); background: var(--pos-color-surface); border: var(--pos-size-search-border) solid var(--pos-color-search-border); border-radius: var(--pos-radius-search); }
  .icon { flex-shrink: 0; inline-size: var(--pos-size-search-icon); block-size: var(--pos-size-search-icon); }
  .control { font-weight: var(--pos-font-weight-medium); }
  .control::placeholder { color: var(--pos-color-text); }
  .clear { flex-shrink: 0; display: grid; place-items: center; padding: 0; border: 0; border-radius: var(--pos-radius-pill); background: var(--pos-color-secondary-fill); color: var(--pos-color-text-secondary); inline-size: var(--pos-size-icon); block-size: var(--pos-size-icon); font: inherit; font-size: var(--pos-font-size-small); line-height: 1; cursor: pointer; }
`;

function createSearchGlyph(): SVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const glyph = document.createElementNS(namespace, "svg");
  glyph.setAttribute("class", "icon");
  glyph.setAttribute("viewBox", "0 0 24 24");
  glyph.setAttribute("aria-hidden", "true");
  const circle = document.createElementNS(namespace, "circle");
  circle.setAttribute("cx", "10.5");
  circle.setAttribute("cy", "10.5");
  circle.setAttribute("r", "7.5");
  const handle = document.createElementNS(namespace, "path");
  handle.setAttribute("d", "m16 16 5.5 5.5");
  for (const shape of [circle, handle]) {
    shape.setAttribute("fill", "none");
    shape.setAttribute("stroke", "currentColor");
    shape.setAttribute("stroke-width", "2.2");
    shape.setAttribute("stroke-linecap", "round");
    glyph.append(shape);
  }
  return glyph;
}

export class SSearchFieldElement extends TextFieldBase {
  static readonly spec: ElementSpec = {
    tag: "s-search-field",
    props: { ...ID_PROP, disabled: DISABLED_PROP, value: VALUE_PROP, placeholder: STRING_PROP },
    events: FIELD_EVENTS,
    slots: [],
  };

  static readonly styles = `${TextFieldBase.styles} ${SEARCH_STYLES}`;

  protected createControl(): TextControl {
    const input = createInput();
    input.setAttribute("role", "searchbox");
    return input;
  }

  protected buildFrame(control: TextControl): HTMLElement[] {
    const clearButton = createButton("clear", "Clear", "×");
    clearButton.addEventListener("click", () => {
      this.setPropValue("value", "");
      this.emit("input");
      this.emit("change");
      control.focus();
    });
    return [createElementWith("div", "frame", createSearchGlyph(), control, clearButton)];
  }

  protected renderChrome(root: ShadowRoot): void {
    const hasValue = readText(this.getPropValue("value")) !== "";
    queryRequired(root, ".clear").hidden = !hasValue || this.getPropValue("disabled") === true;
  }
}
