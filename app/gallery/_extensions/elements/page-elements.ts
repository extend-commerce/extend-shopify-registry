import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, createSvgElement, queryRequired } from "../../_pos/elements/shadow-dom";
import { ACCOUNT_ACTION_CLOSE_EVENT } from "./account-action-events";
import { CUSTOMER_ACCOUNT_ACTION_SPEC, PAGE_SPEC } from "./element-specs";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";

const PAGE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; }
  .header { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--ext-space-base); margin-block-end: var(--ext-space-large); }
  .breadcrumb { flex-basis: 100%; }
  .titles { flex: 1; min-inline-size: 0; }
  .heading { margin: 0; font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); overflow-wrap: anywhere; }
  .subheading { margin: var(--ext-space-small-300) 0 0; color: var(--ext-color-text-subdued); }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ext-space-small); }
  .content { display: flex; flex-direction: column; gap: var(--ext-space-base); }
`;

export class SPageElement extends ExtensionElement {
  static readonly spec = PAGE_SPEC;
  static readonly styles = PAGE_STYLES;

  protected buildBody(root: ShadowRoot): void {
    root.append(
      createElementWith(
        "header",
        "header",
        createElementWith("div", "breadcrumb", createSlot("breadcrumb-actions")),
        createElementWith("div", "titles", createElementWith("h1", "heading"), createElementWith("p", "subheading")),
        createElementWith("div", "actions", createSlot("secondary-actions"), createSlot("primary-action")),
      ),
      createElementWith("div", "content", createSlot()),
    );
  }

  protected describeHost(): string[] {
    const size = this.getPropValue("inlineSize") === "large" ? "large" : "base";
    return ["margin-inline: auto", `max-inline-size: var(--ext-size-page-${size})`];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    for (const [selector, prop] of [[".heading", "heading"], [".subheading", "subheading"]] as const) {
      const text = readText(this.getPropValue(prop));
      const element = queryRequired(root, selector);
      element.textContent = text ?? "";
      element.hidden = text === undefined;
    }
  }
}

const ACTION_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; inline-size: 100%; max-inline-size: var(--ext-size-action-width); background: var(--ext-color-surface); border-radius: var(--ext-radius-large); border: var(--ext-size-border-base) solid var(--ext-color-border-subdued); }
  .header { display: flex; align-items: flex-start; gap: var(--ext-space-base); padding: var(--ext-space-base) var(--ext-space-base) 0; }
  .heading { flex: 1; min-inline-size: 0; margin: 0; font-size: var(--ext-font-size-heading); font-weight: var(--ext-font-weight-heading); overflow-wrap: anywhere; }
  .close { display: grid; place-items: center; flex-shrink: 0; padding: var(--ext-space-small-300); border: 0; border-radius: var(--ext-radius-small); background: none; color: inherit; cursor: pointer; }
  .close svg { inline-size: var(--ext-size-icon); block-size: var(--ext-size-icon); }
  .body { padding: var(--ext-space-base); }
  .footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--ext-space-small); padding: 0 var(--ext-space-base) var(--ext-space-base); }
`;

function createCloseGlyph(): SVGElement {
  const attributes = { fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" };
  return createSvgElement(
    "svg",
    { viewBox: "0 0 20 20", "aria-hidden": "true" },
    createSvgElement("path", { ...attributes, d: "M5 5l10 10" }),
    createSvgElement("path", { ...attributes, d: "M15 5L5 15" }),
  );
}

export class SCustomerAccountActionElement extends ExtensionElement {
  static readonly spec = CUSTOMER_ACCOUNT_ACTION_SPEC;
  static readonly styles = ACTION_STYLES;

  protected buildBody(root: ShadowRoot): void {
    const closeButton = createElementWith("button", "close", createCloseGlyph());
    closeButton.setAttribute("type", "button");
    closeButton.setAttribute("aria-label", "Close");
    closeButton.addEventListener("click", () => this.emit(ACCOUNT_ACTION_CLOSE_EVENT));
    root.append(
      createElementWith("header", "header", createElementWith("h2", "heading"), closeButton),
      createElementWith("div", "body", createSlot()),
      createElementWith("footer", "footer", createSlot("secondary-actions"), createSlot("primary-action")),
    );
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.setAttribute("role", "dialog");
    const heading = readText(this.getPropValue("heading"));
    const headingElement = queryRequired(root, ".heading");
    headingElement.textContent = heading ?? "";
    if (heading) this.setAttribute("aria-label", heading);
    else this.removeAttribute("aria-label");
  }
}

export const PAGE_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SPageElement, SCustomerAccountActionElement];
