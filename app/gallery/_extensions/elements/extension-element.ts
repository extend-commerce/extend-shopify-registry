import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createSlot } from "../../_pos/elements/shadow-dom";
import { describeLayout, type LayoutKind } from "./layout-style";

/** Rules every extension element inherits. A subclass that sets `styles` has to include this, because a static field replaces the parent's. */
export const EXTENSION_BASE_STYLES = `
  :host { color: var(--ext-color-text); font-family: var(--ext-font-family); font-size: var(--ext-font-size-body); line-height: var(--ext-font-line-height); }
  :host([data-visibility="exclusive"]) {
    position: absolute !important;
    inline-size: var(--ext-size-sr-only) !important;
    block-size: var(--ext-size-sr-only) !important;
    padding: 0 !important;
    overflow: hidden !important;
    clip-path: inset(50%) !important;
    white-space: nowrap !important;
  }
`;

const ROLE_ATTRIBUTES: Readonly<Record<string, string>> = {
  alert: "alert",
  aside: "complementary",
  footer: "contentinfo",
  generic: "generic",
  header: "banner",
  heading: "heading",
  "list-item": "listitem",
  "list-item-separator": "separator",
  main: "main",
  navigation: "navigation",
  none: "none",
  "ordered-list": "list",
  presentation: "presentation",
  section: "region",
  separator: "separator",
  status: "status",
  "unordered-list": "list",
};

/**
 * Base of the checkout and customer account elements. Look values stay in the extension token file.
 * Container-query rules cannot live in the `:host` block, so they go in a second style element.
 */
export class ExtensionElement extends PosElement {
  static readonly styles: string = EXTENSION_BASE_STYLES;

  #queries = "";

  protected buildContent(root: ShadowRoot): void {
    this.buildBody(root);
    const responsive = document.createElement("style");
    responsive.className = "responsive";
    root.append(responsive);
  }

  /** What an element draws inside its shadow root, a single slot unless it says otherwise. The base adds the style element for container queries after it, so no element appends its own. */
  protected buildBody(root: ShadowRoot): void {
    root.append(createSlot());
  }

  protected renderContent(root: ShadowRoot): void {
    const responsive = root.querySelector("style.responsive");
    if (responsive) responsive.textContent = this.#queries;
    this.applyAccessibility();
  }

  protected rememberQueries(queries: string): void {
    this.#queries = queries;
  }

  protected applyControl(control: HTMLElement): void {
    const href = readText(this.readOwn("href"));
    const commandFor = readText(this.readOwn("commandFor"));
    const target = this.readOwn("target");
    const label = readText(this.readOwn("accessibilityLabel"));
    const interestFor = readText(this.readOwn("interestFor"));
    if (control instanceof HTMLAnchorElement) {
      if (href) control.href = href;
      else control.removeAttribute("href");
      if (target === "_blank") control.target = "_blank";
      else control.removeAttribute("target");
    }
    if (label === undefined) control.removeAttribute("aria-label");
    else control.setAttribute("aria-label", label);
    if (interestFor === undefined) control.removeAttribute("interestfor");
    else control.setAttribute("interestfor", interestFor);
    if (commandFor === undefined) control.removeAttribute("commandfor");
    else control.setAttribute("commandfor", commandFor);
  }

  protected layoutHost(kind: LayoutKind): string[] {
    const layout = describeLayout(this.getPropValues(), kind);
    this.rememberQueries(layout.queries);
    return [...layout.host];
  }

  protected readOwn(name: string): unknown {
    if (!(name in this.extensionClass().spec.props)) return undefined;
    return this.getPropValue(name);
  }

  private applyAccessibility(): void {
    const label = this.readOwn("accessibilityLabel");
    if (typeof label === "string" && label !== "") this.setAttribute("aria-label", label);
    else this.removeAttribute("aria-label");

    const visibility = this.readOwn("accessibilityVisibility");
    if (visibility === "hidden") this.setAttribute("aria-hidden", "true");
    else this.removeAttribute("aria-hidden");
    if (visibility === "exclusive") this.dataset.visibility = "exclusive";
    else delete this.dataset.visibility;

    const role = this.readOwn("accessibilityRole");
    const mapped = typeof role === "string" && role !== "heading" ? ROLE_ATTRIBUTES[role] : undefined;
    if (mapped) this.setAttribute("role", mapped);
    else this.removeAttribute("role");

    const language = this.readOwn("lang");
    if (typeof language === "string" && language !== "") this.setAttribute("lang", language);
    else this.removeAttribute("lang");

    const direction = this.readOwn("dir");
    if (direction === "ltr" || direction === "rtl" || direction === "auto") this.setAttribute("dir", direction);
    else this.removeAttribute("dir");
  }

  // TypeScript types `constructor` as Function, so reading the subclass spec needs this one cast, as PosElement does.
  private extensionClass(): typeof ExtensionElement {
    return this.constructor as typeof ExtensionElement;
  }
}
