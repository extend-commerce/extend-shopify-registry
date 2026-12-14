import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createSlot, queryRequired } from "../../_pos/elements/shadow-dom";
import { ABBREVIATION_SPEC, HEADING_SPEC, LIST_ITEM_SPEC, ORDERED_LIST_SPEC, PARAGRAPH_SPEC, TEXT_SPEC, TIME_SPEC, UNORDERED_LIST_SPEC } from "./element-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { describeResponsiveDeclarations } from "./layout-style";

const TEXT_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline; }
  .mark { background: var(--ext-color-mark); }
  .redundant { text-decoration: line-through; }
  .emphasis { font-style: italic; }
  .strong { font-weight: var(--ext-font-weight-strong); }
  .small, .offset { font-size: var(--ext-font-size-small); }
`;

function toneColor(tone: unknown, color: unknown): string | undefined {
  if (tone === "custom") return "inherit";
  if (tone === "info" || tone === "success" || tone === "warning" || tone === "critical") return `var(--ext-color-${tone}-text)`;
  if (color === "subdued") return "var(--ext-color-text-subdued)";
  return undefined;
}

const TEXT_FRAMES: Readonly<Record<string, string>> = {
  strong: "strong",
  emphasis: "em",
  mark: "mark",
  small: "small",
  redundant: "s",
};

export class STextElement extends ExtensionElement {
  static readonly spec = TEXT_SPEC;
  static readonly styles = TEXT_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const frame = document.createElement("span");
    frame.className = "frame";
    frame.append(createSlot());
    root.append(frame);
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected describeHost(): string[] {
    const tone = toneColor(this.getPropValue("tone"), this.getPropValue("color"));
    const type = this.getPropValue("type");
    const responsive = describeResponsiveDeclarations(this.getPropValue("display"), (plain) => (plain === "none" ? ["display: none"] : []));
    this.rememberQueries(responsive.queries);
    return [
      ...(type === "small" || type === "offset" ? ["font-size: var(--ext-font-size-small)"] : []),
      ...(type === "strong" ? ["font-weight: var(--ext-font-weight-strong)"] : []),
      ...(tone ? [`color: ${tone}`] : []),
      ...responsive.host,
    ];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const type = this.getPropValue("type");
    const tagName = typeof type === "string" ? TEXT_FRAMES[type] ?? "span" : "span";
    const frame = queryRequired(root, ".frame");
    if (frame.localName === tagName) {
      frame.className = `frame${typeof type === "string" && type !== "generic" ? ` ${type}` : ""}`;
      return;
    }
    const replacement = document.createElement(tagName);
    replacement.className = `frame${typeof type === "string" && type !== "generic" ? ` ${type}` : ""}`;
    replacement.append(...frame.childNodes);
    frame.replaceWith(replacement);
  }
}

const PARAGRAPH_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; margin: 0; }
`;

export class SParagraphElement extends ExtensionElement {
  static readonly spec = PARAGRAPH_SPEC;
  static readonly styles = PARAGRAPH_STYLES;

  protected describeHost(): string[] {
    const tone = toneColor(this.getPropValue("tone"), this.getPropValue("color"));
    const align = this.getPropValue("textAlign");
    return [
      ...(this.getPropValue("type") === "small" ? ["font-size: var(--ext-font-size-small)"] : []),
      ...(tone ? [`color: ${tone}`] : []),
      ...(align === "start" || align === "end" || align === "center" ? [`text-align: ${align}`] : []),
    ];
  }
}

const HEADING_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  h2 { margin: 0; font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); }
`;

export class SHeadingElement extends ExtensionElement {
  static readonly spec = HEADING_SPEC;
  static readonly styles = HEADING_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const heading = document.createElement("h2");
    heading.append(createSlot());
    root.append(heading);
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  // The types say a host that already renders an h2 should not also set role=heading.
  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const role = this.getPropValue("accessibilityRole");
    const frame = root.querySelector("h2, .plain");
    if (!frame) return;
    const plain = role === "none" || role === "presentation";
    if (plain && frame.localName === "h2") {
      const replacement = document.createElement("div");
      replacement.className = "plain";
      replacement.append(...frame.childNodes);
      frame.replaceWith(replacement);
    }
    if (!plain && frame.localName !== "h2") {
      const replacement = document.createElement("h2");
      replacement.append(...frame.childNodes);
      frame.replaceWith(replacement);
    }
    if (role === "none") this.setAttribute("aria-hidden", "true");
  }
}

const LIST_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; margin: 0; padding: 0; }
`;

export class SUnorderedListElement extends ExtensionElement {
  static readonly spec = UNORDERED_LIST_SPEC;
  static readonly styles = LIST_STYLES;
}

export class SOrderedListElement extends ExtensionElement {
  static readonly spec = ORDERED_LIST_SPEC;
  static readonly styles = LIST_STYLES;
}

const LIST_ITEM_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: list-item; margin-inline-start: var(--ext-size-list-inset); }
  :host-context(s-unordered-list) { list-style: disc; }
  :host-context(s-ordered-list) { list-style: decimal; }
`;

export class SListItemElement extends ExtensionElement {
  static readonly spec = LIST_ITEM_SPEC;
  static readonly styles = LIST_ITEM_STYLES;
}

const ABBREVIATION_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline; text-decoration: underline dotted; cursor: help; }
`;

export class SAbbreviationElement extends ExtensionElement {
  static readonly spec = ABBREVIATION_SPEC;
  static readonly styles = ABBREVIATION_STYLES;
}

const TIME_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline; }
`;

export class STimeElement extends ExtensionElement {
  static readonly spec = TIME_SPEC;
  static readonly styles = TIME_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const time = document.createElement("time");
    time.append(createSlot());
    root.append(time);
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const dateTime = readText(this.getPropValue("dateTime"));
    const time = queryRequired<HTMLTimeElement>(root, "time");
    if (dateTime === undefined) time.removeAttribute("datetime");
    else time.dateTime = dateTime;
  }
}

export const TEXT_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [
  SAbbreviationElement,
  SHeadingElement,
  SListItemElement,
  SOrderedListElement,
  SParagraphElement,
  STextElement,
  STimeElement,
  SUnorderedListElement,
];
