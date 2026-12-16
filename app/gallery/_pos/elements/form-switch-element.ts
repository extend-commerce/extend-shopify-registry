import type { ElementSpec } from "./element-spec";
import { createElementWith, queryRequired, showOptionalText } from "./form-dom";
import { DISABLED_PROP, FIELD_TEXT_PROPS, STRING_PROP } from "./form-specs";
import { PosElement } from "./pos-element";

const SWITCH_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); color: var(--pos-color-text); line-height: var(--pos-font-line-height); }
  :host([data-disabled]) { opacity: var(--pos-state-disabled-opacity); }
  .root { display: inline-flex; align-items: flex-start; gap: var(--pos-size-switch-label-gap); cursor: pointer; }
  :host([data-disabled]) .root { cursor: default; }
  .input { position: absolute; opacity: 0; inline-size: var(--pos-size-switch-width); block-size: var(--pos-size-switch-height); margin: 0; pointer-events: none; }
  .track { flex-shrink: 0; display: flex; align-items: center; box-sizing: border-box; inline-size: var(--pos-size-switch-width); block-size: var(--pos-size-switch-height); padding-inline: calc(var(--pos-size-switch-inset) - var(--pos-size-switch-border)); border: var(--pos-size-switch-border) solid var(--pos-color-switch-off-border); border-radius: var(--pos-radius-pill); background: var(--pos-color-switch-off-fill); }
  .thumb { inline-size: var(--pos-size-switch-thumb); block-size: var(--pos-size-switch-thumb); border-radius: var(--pos-radius-pill); background: var(--pos-color-switch-thumb); box-shadow: 0 0 var(--pos-space-small-200) var(--pos-color-shadow); }
  .input:checked + .track { justify-content: flex-end; background: var(--pos-color-action); border-color: var(--pos-color-action); }
  .input:focus-visible + .track { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: var(--pos-space-small-400); }
  .text { display: flex; flex-direction: column; min-block-size: var(--pos-size-switch-height); justify-content: center; }
  .label { font-size: var(--pos-font-size-body); }
  .details { font-size: var(--pos-font-size-small); color: var(--pos-color-field-details); }
  .error { font-size: var(--pos-font-size-small); color: var(--pos-color-critical-text); }
`;

export class SSwitchElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-switch",
    props: {
      disabled: DISABLED_PROP,
      value: STRING_PROP,
      ...FIELD_TEXT_PROPS,
      labelAccessibilityVisibility: { type: "keyword", values: ["exclusive", "visible"], default: "visible" },
      accessibilityLabel: STRING_PROP,
      defaultChecked: { type: "boolean" },
      checked: { type: "boolean" },
    },
    events: ["change", "input"],
    slots: [],
  };

  static readonly styles = SWITCH_STYLES;

  /** `checked` wins once it has been set, by the template or by the user. Until then `defaultChecked` decides. */
  protected getPropValue(name: string): unknown {
    if (name !== "checked") return super.getPropValue(name);
    return super.getPropValue("checked") ?? super.getPropValue("defaultChecked") ?? false;
  }

  protected buildContent(root: ShadowRoot): void {
    const input = createElementWith("input", "input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    // The native input event would reach the host before `checked` is up to date, so `change` fires both of Shopify's events.
    input.addEventListener("input", (event) => event.stopPropagation());
    input.addEventListener("change", (event) => {
      event.stopPropagation();
      this.setPropValue("checked", input.checked);
      this.emit("input");
      this.emit("change");
    });
    const text = createElementWith("span", "text", createElementWith("span", "label"), createElementWith("span", "details"), createElementWith("span", "error"));
    root.append(createElementWith("label", "root", input, createElementWith("span", "track", createElementWith("span", "thumb")), text));
  }

  protected renderContent(root: ShadowRoot): void {
    const { disabled, label, details, error, accessibilityLabel, labelAccessibilityVisibility, value } = this.getPropValues();
    const input = queryRequired<HTMLInputElement>(root, ".input");
    input.checked = this.getPropValue("checked") === true;
    input.disabled = disabled === true;
    input.value = typeof value === "string" ? value : "on";
    const hasLabel = typeof label === "string" && label !== "";
    const shownLabel = hasLabel && labelAccessibilityVisibility !== "exclusive" ? label : "";
    showOptionalText(queryRequired(root, ".label"), shownLabel);
    showOptionalText(queryRequired(root, ".details"), details);
    showOptionalText(queryRequired(root, ".error"), error);
    queryRequired(root, ".text").hidden = [shownLabel, details, error].every((text) => typeof text !== "string" || text === "");
    const accessibleName = typeof accessibilityLabel === "string" && accessibilityLabel !== "" ? accessibilityLabel : hasLabel ? label : null;
    if (typeof accessibleName === "string") input.setAttribute("aria-label", accessibleName);
    else input.removeAttribute("aria-label");
    this.toggleAttribute("data-disabled", disabled === true);
  }
}
