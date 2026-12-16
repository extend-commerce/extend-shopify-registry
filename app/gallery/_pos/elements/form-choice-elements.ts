import type { ElementSpec } from "./element-spec";
import { createElementWith, queryRequired } from "./form-dom";
import { DISABLED_PROP } from "./form-specs";
import { countEnclosingSections } from "./layout-text-elements";
import { PosElement } from "./pos-element";
import { ID_PROP } from "./shared-specs";

const CHECK_PATH = "M4 8.5 7 11.5 12 5";

const CHOICE_STYLES = `
  :host { display: flex; align-items: center; box-sizing: border-box; min-block-size: var(--pos-size-choice-row-pitch-in-section); font-family: var(--pos-font-family); font-size: var(--pos-font-size-body); line-height: var(--pos-font-line-height); color: var(--pos-color-text); cursor: pointer; }
  :host([data-disabled]) { opacity: var(--pos-state-disabled-opacity); cursor: default; }
  :host(:focus-visible) { outline: var(--pos-state-focus-width) solid var(--pos-color-action); }
  .row { display: flex; align-items: center; gap: var(--pos-size-choice-label-gap); inline-size: 100%; }
  .indicator { flex-shrink: 0; box-sizing: border-box; display: grid; place-items: center; inline-size: var(--pos-size-choice-radio); block-size: var(--pos-size-choice-radio); border: var(--pos-size-choice-ring-width) solid var(--pos-color-text); border-radius: var(--pos-radius-pill); }
  :host([data-multiple]) .indicator { border-radius: var(--pos-radius-checkbox); }
  .dot { inline-size: var(--pos-size-choice-dot); block-size: var(--pos-size-choice-dot); border-radius: var(--pos-radius-pill); background: var(--pos-color-text); visibility: hidden; }
  .check { display: none; inline-size: 100%; block-size: 100%; color: var(--pos-color-surface); }
  :host([data-selected]) .dot { visibility: visible; }
  :host([data-multiple]) .dot { display: none; }
  :host([data-multiple]) .check { display: block; visibility: hidden; }
  :host([data-multiple][data-selected]) .indicator { background: var(--pos-color-text); }
  :host([data-multiple][data-selected]) .check { visibility: visible; }
  .label { flex: 1; min-inline-size: 0; }
`;

function createCheckGlyph(): SVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const glyph = document.createElementNS(namespace, "svg");
  glyph.setAttribute("class", "check");
  glyph.setAttribute("viewBox", "0 0 16 16");
  glyph.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", CHECK_PATH);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  glyph.append(path);
  return glyph;
}

export class SChoiceElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-choice",
    props: { ...ID_PROP, disabled: DISABLED_PROP, value: { type: "string", default: "" }, selected: { type: "boolean" } },
    events: [],
    slots: [],
  };

  static readonly styles = CHOICE_STYLES;

  #isMultiple = false;

  /** The list tells its choices whether they are checkboxes or radios. */
  setMultiple(isMultiple: boolean): void {
    this.#isMultiple = isMultiple;
    this.requestUpdate();
  }

  readChoiceValue(): string {
    return String(this.getPropValue("value"));
  }

  isSelected(): boolean {
    return this.getPropValue("selected") === true;
  }

  isDisabled(): boolean {
    return this.getPropValue("disabled") === true;
  }

  setSelected(isSelected: boolean): void {
    this.setPropValue("selected", isSelected);
  }

  protected buildContent(root: ShadowRoot): void {
    const indicator = createElementWith("span", "indicator", createElementWith("span", "dot"), createCheckGlyph());
    indicator.setAttribute("aria-hidden", "true");
    root.append(createElementWith("div", "row", indicator, createElementWith("span", "label", document.createElement("slot"))));
  }

  protected renderContent(): void {
    const isDisabled = this.isDisabled();
    const isSelected = this.isSelected();
    this.toggleAttribute("data-selected", isSelected);
    this.toggleAttribute("data-disabled", isDisabled);
    this.toggleAttribute("data-multiple", this.#isMultiple);
    this.setAttribute("role", this.#isMultiple ? "checkbox" : "radio");
    this.setAttribute("aria-checked", String(isSelected));
    this.setAttribute("aria-disabled", String(isDisabled));
    this.tabIndex = isDisabled ? -1 : 0;
  }
}

const LIST_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); color: var(--pos-color-text); }
  :host(:not([data-flat]):not([data-roomy])) ::slotted(s-choice) { min-block-size: var(--pos-size-choice-row-pitch); }
`;

function isChoice(node: unknown): node is SChoiceElement {
  return node instanceof SChoiceElement;
}

function readValues(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.map(String) : undefined;
}

export class SChoiceListElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-choice-list",
    props: { ...ID_PROP, values: { type: "object" }, multiple: { type: "boolean" } },
    events: ["change", "input"],
    slots: [],
  };

  static readonly styles = LIST_STYLES;

  /** `values` is what the template set, or else whatever the choices' `selected` flags say. */
  protected getPropValue(name: string): unknown {
    if (name !== "values") return super.getPropValue(name);
    return readValues(super.getPropValue("values")) ?? this.#listChoices().filter((choice) => choice.isSelected()).map((choice) => choice.readChoiceValue());
  }

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    queryRequired<HTMLSlotElement>(root, "slot").addEventListener("slotchange", () => this.requestUpdate());
    this.addEventListener("click", (event) => this.#select(event.target));
    this.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.#select(event.target);
    });
  }

  // A card, like Shopify's own image of a bare choice list. Inside a section the section is the card.
  protected describeHost(): string[] {
    if (countEnclosingSections(this) > 0) return [];
    return [
      "background: var(--pos-color-surface)",
      "border-radius: var(--pos-radius-card)",
      "box-shadow: 0 0 var(--pos-space-large) var(--pos-color-shadow)",
      "padding-block: var(--pos-size-choice-card-padding-block)",
      "padding-inline: var(--pos-size-card-padding-inline)",
    ];
  }

  protected renderContent(): void {
    const isMultiple = this.getPropValue("multiple") === true;
    this.toggleAttribute("data-flat", countEnclosingSections(this) > 0);
    // Shopify's scroll box image spaces its rows like a section does, 41 points, not like a bare list.
    this.toggleAttribute("data-roomy", this.closest("s-scroll-box") !== null);
    this.setAttribute("role", isMultiple ? "group" : "radiogroup");
    const choices = this.#listChoices();
    const chosen = readValues(super.getPropValue("values"));
    let hasSelection = false;
    for (const choice of choices) {
      choice.setMultiple(isMultiple);
      if (chosen === undefined) continue;
      const isChosen: boolean = chosen.includes(choice.readChoiceValue()) && (isMultiple || !hasSelection);
      hasSelection ||= isChosen;
      choice.setSelected(isChosen);
    }
  }

  #listChoices(): SChoiceElement[] {
    return [...this.querySelectorAll<HTMLElement>("s-choice")].filter(isChoice);
  }

  #select(target: EventTarget | null): void {
    const choice = target instanceof Element ? target.closest("s-choice") : null;
    if (!isChoice(choice) || choice.isDisabled()) return;
    const isMultiple = this.getPropValue("multiple") === true;
    const value = choice.readChoiceValue();
    const current = readValues(this.getPropValue("values")) ?? [];
    if (!isMultiple && current.includes(value)) return;
    const next = isMultiple ? (current.includes(value) ? current.filter((existing) => existing !== value) : [...current, value]) : [value];
    this.setPropValue("values", next);
    this.emit("input");
    this.emit("change");
  }
}
