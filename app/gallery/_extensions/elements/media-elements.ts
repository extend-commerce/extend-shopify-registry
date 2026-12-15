import { buildQrSvgPath } from "../../_pos/elements/media-elements";
import { PosElement } from "../../_pos/elements/pos-element";
import { readText } from "../../_pos/elements/prop-readers";
import { createElementWith, createSlot, createSvgElement, queryRequired } from "../../_pos/elements/shadow-dom";
import { EXTENSION_BASE_STYLES, ExtensionElement } from "./extension-element";
import { describeLayout } from "./layout-style";
import { ICON_SPEC, IMAGE_GROUP_SPEC, IMAGE_SPEC, PAYMENT_ICON_SPEC, PRODUCT_THUMBNAIL_SPEC, QR_CODE_SPEC } from "./media-specs";
import { createPolarisIcon, readPolarisIcon } from "./polaris-icon";
import { createResponsiveStyle } from "./responsive-style";

const ICON_SIZES = ["small-200", "small-100", "small", "base", "large", "large-100"] as const;
const IMAGE_GROUP_CELLS = 4;
const QR_ERROR_MESSAGE = "This content does not fit in a QR code.";

const ICON_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-flex; flex-shrink: 0; vertical-align: middle; inline-size: var(--ext-size-icon-base); block-size: var(--ext-size-icon-base); }
  ${ICON_SIZES.map((size) => `:host([data-size="${size}"]) { inline-size: var(--ext-size-icon-${size}); block-size: var(--ext-size-icon-${size}); }`).join("\n  ")}
  :host([data-tone="info"]) { color: var(--ext-color-info-text); }
  :host([data-tone="success"]) { color: var(--ext-color-success-text); }
  :host([data-tone="warning"]) { color: var(--ext-color-warning-text); }
  :host([data-tone="critical"]) { color: var(--ext-color-critical-text); }
  :host([data-tone="neutral"]) { color: var(--ext-color-neutral-text); }
  :host([data-tone="custom"]) { color: inherit; }
  svg, .stand-in { inline-size: 100%; block-size: 100%; }
  svg { fill: currentColor; }
  .stand-in { box-sizing: border-box; border: var(--ext-size-border-base) dashed currentColor; border-radius: var(--ext-radius-small); }
`;

/** An icon from Polaris's set, in the text colour or a tone. A name Polaris lacks shows a dashed box, and a filled name shows its outline, marked `data-approximate`. */
export class SIconElement extends ExtensionElement {
  static readonly spec = ICON_SPEC;
  static readonly styles = ICON_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle());
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const name = readText(this.getPropValue("type")) ?? "";
    const size = this.getPropValue("size");
    const tone = this.getPropValue("tone");
    this.dataset.size = typeof size === "string" ? size : "base";
    if (typeof tone === "string") this.dataset.tone = tone;
    else delete this.dataset.tone;
    this.setAttribute("aria-hidden", "true");
    root.querySelector("svg, .stand-in")?.remove();
    this.toggleAttribute("data-approximate", name !== "" && readPolarisIcon(name)?.isExact === false);
    this.toggleAttribute("data-missing-drawing", name !== "" && readPolarisIcon(name) === undefined);
    if (name === "") return;
    const drawing = createPolarisIcon(name);
    if (drawing) {
      root.append(drawing);
      return;
    }
    const standIn = createElementWith("span", "stand-in");
    standIn.title = name;
    root.append(standIn);
  }
}

const IMAGE_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: block; overflow: hidden; inline-size: 100%; }
  :host([data-inline-size="auto"]) { inline-size: auto; }
  .frame { display: block; inline-size: 100%; block-size: 100%; overflow: hidden; border-radius: inherit; }
  .picture { display: block; inline-size: 100%; block-size: 100%; object-fit: contain; }
  :host([data-fit="cover"]) .picture { object-fit: cover; }
  .placeholder { display: grid; place-items: center; box-sizing: border-box; inline-size: 100%; block-size: 100%; min-block-size: var(--ext-size-thumbnail-base); background: var(--ext-color-stand-in-fill); color: var(--ext-color-text-subdued); }
  .placeholder svg { inline-size: var(--ext-size-icon-large); block-size: var(--ext-size-icon-large); fill: currentColor; }
  [hidden] { display: none; }
`;

/**
 * Builds an image from its source. While the source is missing, loading or broken it shows a pale box with an
 * image icon, so the page keeps its shape and no text of the alt is drawn in its place.
 */
abstract class PictureElement extends ExtensionElement {
  static readonly styles: string = IMAGE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const picture = document.createElement("img");
    picture.className = "picture";
    picture.hidden = true;
    picture.addEventListener("load", () => this.showPicture(true));
    picture.addEventListener("error", () => this.showPicture(false));
    const placeholder = createElementWith("div", "placeholder");
    const icon = createPolarisIcon("image");
    if (icon) placeholder.append(icon);
    root.append(createResponsiveStyle(), createElementWith("div", "frame", picture, placeholder));
  }

  protected applyPicture(root: ShadowRoot): void {
    const picture = queryRequired<HTMLImageElement>(root, ".picture");
    const source = readText(this.getPropValue("src"));
    const sourceSet = readText(this.getPropValue("srcSet"));
    const sizes = readText(this.getPropValue("sizes"));
    picture.alt = readText(this.getPropValue("alt")) ?? "";
    for (const [name, value] of [["srcset", sourceSet], ["sizes", sizes]] as const) {
      if (value === undefined) picture.removeAttribute(name);
      else picture.setAttribute(name, value);
    }
    if (source === undefined && sourceSet === undefined) {
      picture.removeAttribute("src");
      this.showPicture(false);
      return;
    }
    if (source !== undefined && picture.getAttribute("src") !== source) {
      this.showPicture(false);
      picture.setAttribute("src", source);
    }
  }

  private showPicture(isLoaded: boolean): void {
    const root = this.shadowRoot;
    if (!root) return;
    queryRequired(root, ".picture").hidden = !isLoaded;
    queryRequired(root, ".placeholder").hidden = isLoaded;
  }
}

export class SImageElement extends PictureElement {
  static readonly spec = IMAGE_SPEC;

  protected describeHost(): string[] {
    const { border, borderRadius, borderStyle, borderWidth, aspectRatio } = this.getPropValues();
    const frame = describeLayout({ border, borderRadius, borderStyle, borderWidth }, "box").host;
    return [...frame, ...(typeof aspectRatio === "string" ? [`aspect-ratio: ${aspectRatio}`] : [])];
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.applyPicture(root);
    const inlineSize = this.getPropValue("inlineSize");
    this.dataset.inlineSize = inlineSize === "auto" ? "auto" : "fill";
    this.dataset.fit = this.getPropValue("objectFit") === "cover" ? "cover" : "contain";
    const picture = queryRequired<HTMLImageElement>(root, ".picture");
    const loading = this.getPropValue("loading");
    if (loading === "lazy" || loading === "eager") picture.loading = loading;
    else picture.removeAttribute("loading");
    const role = this.getPropValue("accessibilityRole");
    if (role === "none" || role === "presentation") this.setAttribute("role", "presentation");
    else this.setAttribute("role", "img");
    const alt = readText(this.getPropValue("alt"));
    if (role === "none" || role === "presentation" || alt === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", alt);
  }
}

const THUMBNAIL_STYLES = `
  ${IMAGE_STYLES}
  :host { position: relative; display: inline-block; overflow: visible; inline-size: var(--ext-size-thumbnail-base); block-size: var(--ext-size-thumbnail-base); vertical-align: middle; }
  :host([data-size="small"]) { inline-size: var(--ext-size-thumbnail-small); block-size: var(--ext-size-thumbnail-small); }
  :host([data-size="small-100"]) { inline-size: var(--ext-size-thumbnail-small-100); block-size: var(--ext-size-thumbnail-small-100); }
  .frame { box-sizing: border-box; border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); }
  .picture { object-fit: cover; }
  .count { position: absolute; inset-block-start: calc(var(--ext-size-thumbnail-badge) / -2); inset-inline-end: calc(var(--ext-size-thumbnail-badge) / -2); box-sizing: border-box; display: grid; place-items: center; min-inline-size: var(--ext-size-thumbnail-badge); block-size: var(--ext-size-thumbnail-badge); padding-inline: var(--ext-space-small-300); border-radius: var(--ext-radius-max); background: var(--ext-color-thumbnail-badge); color: var(--ext-color-thumbnail-badge-text); font-size: var(--ext-font-size-small); }
`;

/** A product picture with the quantity in a badge on its corner when `totalItems` is set. */
export class SProductThumbnailElement extends PictureElement {
  static readonly spec = PRODUCT_THUMBNAIL_SPEC;
  static readonly styles = THUMBNAIL_STYLES;

  protected buildContent(root: ShadowRoot): void {
    super.buildContent(root);
    root.append(createElementWith("span", "count"));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.applyPicture(root);
    const size = this.getPropValue("size");
    this.dataset.size = typeof size === "string" ? size : "base";
    const total = this.getPropValue("totalItems");
    const count = queryRequired(root, ".count");
    count.hidden = typeof total !== "number";
    count.textContent = typeof total === "number" ? String(total) : "";
    this.setAttribute("role", "img");
    const alt = readText(this.getPropValue("alt"));
    if (alt === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", typeof total === "number" ? `${alt}, quantity ${total}` : alt);
  }
}

const IMAGE_GROUP_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: flex; flex-wrap: nowrap; gap: var(--ext-space-small-300); }
  ::slotted(*) { flex-shrink: 0; inline-size: var(--ext-size-image-group-cell) !important; block-size: var(--ext-size-image-group-cell); border-radius: var(--ext-radius-base); overflow: hidden; }
  .more { display: grid; place-items: center; box-sizing: border-box; flex-shrink: 0; inline-size: var(--ext-size-image-group-cell); block-size: var(--ext-size-image-group-cell); border-radius: var(--ext-radius-base); background: var(--ext-color-subdued-fill); color: var(--ext-color-text); font-weight: var(--ext-font-weight-strong); }
  .more[hidden] { display: none; }
`;

/** Up to four pictures in a row. When more are meant than fit, three show and the fourth cell says how many are left. */
export class SImageGroupElement extends ExtensionElement {
  static readonly spec = IMAGE_GROUP_SPEC;
  static readonly styles = IMAGE_GROUP_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const slot = createSlot();
    slot.addEventListener("slotchange", () => this.requestUpdate());
    root.append(createResponsiveStyle(), slot, createElementWith("span", "more"));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const pictures = Array.from(this.children);
    const declared = this.getPropValue("totalItems");
    const total = Math.max(typeof declared === "number" ? declared : 0, pictures.length);
    const visible = total > IMAGE_GROUP_CELLS ? IMAGE_GROUP_CELLS - 1 : pictures.length;
    pictures.forEach((picture, index) => {
      // A child in a slot that has no slot element is not drawn.
      if (index < visible) picture.removeAttribute("slot");
      else picture.setAttribute("slot", "overflow");
    });
    const more = queryRequired(root, ".more");
    more.hidden = total <= visible;
    more.textContent = `+${total - visible}`;
    this.setAttribute("role", "group");
  }
}

const PAYMENT_ICON_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { display: inline-grid; place-items: center; box-sizing: border-box; inline-size: var(--ext-size-payment-icon-width); block-size: var(--ext-size-payment-icon-height); padding-inline: var(--ext-space-small-400); overflow: hidden; border: var(--ext-size-border-base) solid var(--ext-color-stand-in-line); border-radius: var(--ext-radius-small); background: var(--ext-color-stand-in-fill); font-size: var(--ext-font-size-small); font-weight: var(--ext-font-weight-strong); line-height: 1; text-transform: uppercase; vertical-align: middle; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

/** The box is 38 pixels wide, so a brand of several words shows its initials, and its full name stays in the tooltip. */
function readPaymentBrandLabel(type: string): string {
  const words = type.split(/[_-]/).filter((word) => word !== "");
  if (words.length < 2) return words.join("");
  return words.map((word) => word.charAt(0)).join("");
}

/** A labelled stand-in for a payment brand's logo. The preview carries no brand artwork, so the box names the brand. */
export class SPaymentIconElement extends ExtensionElement {
  static readonly spec = PAYMENT_ICON_SPEC;
  static readonly styles = PAYMENT_ICON_STYLES;

  protected buildContent(root: ShadowRoot): void {
    root.append(createResponsiveStyle(), createElementWith("span", "name"));
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    const type = readText(this.getPropValue("type")) ?? "";
    queryRequired(root, ".name").textContent = readPaymentBrandLabel(type);
    this.title = type.replaceAll("_", " ").replaceAll("-", " ");
    this.setAttribute("role", "img");
    this.setAttribute("aria-label", readText(this.getPropValue("accessibilityLabel")) ?? type);
    this.setAttribute("data-stand-in", "");
  }
}

const QR_STYLES = `
  ${EXTENSION_BASE_STYLES}
  :host { position: relative; display: block; box-sizing: border-box; inline-size: var(--ext-size-qr-base); aspect-ratio: 1; background: var(--ext-color-surface); }
  :host([data-size="fill"]) { inline-size: 100%; }
  :host([data-border="base"]) { border: var(--ext-size-border-base) solid var(--ext-color-border); border-radius: var(--ext-radius-base); }
  svg { display: block; inline-size: 100%; block-size: 100%; }
  path { fill: var(--ext-color-text); }
  .logo { position: absolute; inset: 0; margin: auto; inline-size: var(--ext-size-qr-logo-share); block-size: var(--ext-size-qr-logo-share); object-fit: contain; background: var(--ext-color-surface); }
  .failed { display: grid; place-items: center; box-sizing: border-box; inline-size: 100%; block-size: 100%; padding: var(--ext-space-small-100); text-align: center; color: var(--ext-color-critical-text); font-size: var(--ext-font-size-small); }
  [hidden] { display: none; }
`;

/** A real, scannable QR code drawn from `content`, in the encoder that the POS preview already has. Content it cannot hold fires `error`. */
export class SQrCodeElement extends ExtensionElement {
  static readonly spec = QR_CODE_SPEC;
  static readonly styles = QR_STYLES;

  #failedContent: string | undefined;

  protected buildContent(root: ShadowRoot): void {
    const logo = document.createElement("img");
    logo.className = "logo";
    logo.alt = "";
    const failed = createElementWith("div", "failed");
    failed.textContent = QR_ERROR_MESSAGE;
    root.append(createResponsiveStyle(), failed, logo);
  }

  protected renderContent(root: ShadowRoot): void {
    super.renderContent(root);
    this.dataset.size = this.getPropValue("size") === "fill" ? "fill" : "base";
    this.dataset.border = this.getPropValue("border") === "none" ? "none" : "base";
    this.setAttribute("role", "img");
    this.setAttribute("aria-label", readText(this.getPropValue("accessibilityLabel")) ?? "QR code");
    root.querySelector("svg")?.remove();
    const content = readText(this.getPropValue("content")) ?? "";
    const logoSource = readText(this.getPropValue("logo"));
    const logo = queryRequired<HTMLImageElement>(root, ".logo");
    const failed = queryRequired(root, ".failed");
    const drawing = this.drawCode(content);
    failed.hidden = drawing !== undefined;
    logo.hidden = drawing === undefined || logoSource === undefined;
    if (logoSource === undefined) logo.removeAttribute("src");
    else logo.setAttribute("src", logoSource);
    if (drawing) root.prepend(drawing);
  }

  private drawCode(content: string): SVGElement | undefined {
    try {
      if (content === "") throw new RangeError(QR_ERROR_MESSAGE);
      const { path, size } = buildQrSvgPath(content);
      this.#failedContent = undefined;
      return createSvgElement("svg", { viewBox: `0 0 ${size} ${size}`, "shape-rendering": "crispEdges", "aria-hidden": "true" }, createSvgElement("path", { d: path }));
    } catch (cause) {
      if (this.#failedContent !== content) {
        this.#failedContent = content;
        this.dispatchEvent(Object.assign(new Event("error"), { cause }));
      }
      return undefined;
    }
  }
}

export const MEDIA_ELEMENT_CLASSES: readonly (typeof PosElement)[] = [SIconElement, SImageElement, SImageGroupElement, SProductThumbnailElement, SPaymentIconElement, SQrCodeElement];
