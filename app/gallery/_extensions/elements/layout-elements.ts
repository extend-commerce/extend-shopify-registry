import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { BOX_SPEC, DIVIDER_SPEC, GRID_ITEM_SPEC, GRID_SPEC, QUERY_CONTAINER_SPEC, SCROLL_BOX_SPEC, SECTION_SPEC, STACK_SPEC } from "./element-specs";

export class SBoxElement extends ExtensionElement {
  static readonly spec = BOX_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("box");
  }
}

export class SStackElement extends ExtensionElement {
  static readonly spec = STACK_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("stack");
  }
}

export class SGridElement extends ExtensionElement {
  static readonly spec = GRID_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("grid");
  }
}

export class SGridItemElement extends ExtensionElement {
  static readonly spec = GRID_ITEM_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("grid-item");
  }
}

const QUERY_CONTAINER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; container-type: inline-size; }
`;

export class SQueryContainerElement extends ExtensionElement {
  static readonly spec = QUERY_CONTAINER_SPEC;
  static readonly styles = QUERY_CONTAINER_STYLES;

  protected describeHost(): string[] {
    const name = readText(this.getPropValue("containerName"));
    return [`container-name: s-default${name ? ` ${name}` : ""}`];
  }
}

export class SScrollBoxElement extends ExtensionElement {
  static readonly spec = SCROLL_BOX_SPEC;

  protected describeHost(): string[] {
    return this.layoutHost("scroll");
  }
}

const SECTION_STYLES = `
  ${EXTENSION_BASE_STYLES}
  .heading { margin: 0 0 var(--ext-space-small); font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); }
`;

export class SSectionElement extends ExtensionElement {
  static readonly spec = SECTION_SPEC;
  static readonly styles = SECTION_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createElementWith("h2", "heading"), createSlot());
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected describeHost(): string[] {
    const padding = this.getPropValue("padding");
    const keyword = padding === "none" ? "none" : "base";
    return [`padding: ${keyword === "none" ? "0" : "var(--ext-space-base)"}`];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const heading = readText(this.getPropValue("heading"));
    const headingElement = queryRequired(root, ".heading");
    headingElement.textContent = heading ?? "";
    headingElement.hidden = heading === undefined;
  }
}

const DIVIDER_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { background: var(--ext-color-border); flex-shrink: 0; }
`;

export class SDividerElement extends ExtensionElement {
  static readonly spec = DIVIDER_SPEC;
  static readonly styles = DIVIDER_STYLES;

  protected describeHost(): string[] {
    const vertical = this.getPropValue("direction") === "block";
    return vertical ? ["inline-size: var(--ext-size-divider)", "align-self: stretch"] : ["block-size: var(--ext-size-divider)"];
  }
}

export const LAYOUT_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SBoxElement,
  SDividerElement,
  SGridElement,
  SGridItemElement,
  SQueryContainerElement,
  SScrollBoxElement,
  SSectionElement,
  SStackElement,
];
