import { describeBorderRadius } from "./border-radius-model";
import { describeSize } from "./box-model";
import { CARD_SURFACE_DECLARATIONS } from "./card-surface";
import type { ElementSpec } from "./element-spec";
import { readIconDrawing } from "./icon-drawings";
import { createGlyph, GLYPH_STYLES } from "./icon-glyph";
import { PosElement } from "./pos-element";
import { readText } from "./prop-readers";
import { encodeQrMatrix } from "./qr-code-matrix";
import { createElementWith, createSvgElement, queryRequired } from "./shadow-dom";
import { ID_PROP, SIZE_KEYWORDS, SIZE_PROPS } from "./shared-specs";

const IMAGE_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); }
  :host([data-fill]) { inline-size: 100%; }
  .picture { display: block; inline-size: 100%; block-size: 100%; border-radius: inherit; }
  :host(:not([data-fill])) .picture { inline-size: auto; block-size: auto; max-inline-size: 100%; }
  .placeholder { display: grid; place-items: center; box-sizing: border-box; inline-size: 100%; aspect-ratio: var(--pos-size-image-placeholder-ratio); border-radius: var(--pos-radius-image); background: var(--pos-color-accent-fill); color: var(--pos-color-accent-text); }
  .placeholder .mark { inline-size: var(--pos-size-image-placeholder-icon); block-size: var(--pos-size-image-placeholder-icon); }
  ${GLYPH_STYLES}
`;

/** An image, or the blue placeholder while there is no source, while it loads and when it fails, as the docs say. */
export class SImageElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-image",
    props: {
      ...ID_PROP,
      borderRadius: {
        type: "keyword",
        values: [...SIZE_KEYWORDS, "max", "none"],
        maxParts: 4,
      },
      inlineSize: { type: "keyword", values: ["auto", "fill"], default: "fill" },
      objectFit: { type: "keyword", values: ["contain", "cover"], default: "contain" },
      src: { type: "string" },
    },
    events: [],
    slots: [],
  };

  static readonly styles = IMAGE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const picture = document.createElement("img");
    picture.className = "picture";
    picture.alt = "";
    picture.hidden = true;
    picture.addEventListener("load", () => this.showPicture(true));
    picture.addEventListener("error", () => this.showPicture(false));
    const mark = createElementWith("span", "mark", createGlyph(readIconDrawing("image")));
    root.append(picture, createElementWith("div", "placeholder", mark));
  }

  protected describeHost(): string[] {
    return describeBorderRadius(this.getPropValue("borderRadius"));
  }

  protected renderContent(root: ShadowRoot): void {
    const { src, objectFit, inlineSize } = this.getPropValues();
    this.toggleAttribute("data-fill", inlineSize !== "auto");
    const picture = queryRequired<HTMLImageElement>(root, ".picture");
    picture.style.objectFit = typeof objectFit === "string" ? objectFit : "contain";
    const source = readText(src);
    if (source === undefined) {
      picture.removeAttribute("src");
      this.showPicture(false);
      return;
    }
    if (picture.getAttribute("src") !== source) {
      this.showPicture(false);
      picture.src = source;
    }
  }

  private showPicture(isLoaded: boolean): void {
    const root = this.shadowRoot;
    if (!root) return;
    queryRequired(root, ".picture").hidden = !isLoaded;
    queryRequired(root, ".placeholder").hidden = isLoaded;
  }
}

const EMBED_STYLES = `
  :host { display: block; box-sizing: border-box; border-radius: var(--pos-radius-embed); border: var(--pos-size-divider) solid var(--pos-color-border) !important; ${CARD_SURFACE_DECLARATIONS.join("; ")}; overflow: hidden; }
  .paper { box-sizing: border-box; padding: var(--pos-size-embed-padding); }
  .printer { inline-size: var(--pos-size-embed-icon); block-size: var(--pos-size-embed-icon); margin-block-end: var(--pos-size-embed-padding); color: var(--pos-color-spinner-segment); }
  .bars { display: flex; flex-direction: column; gap: var(--pos-size-embed-group-gap); }
  .group { display: flex; flex-direction: column; gap: var(--pos-size-embed-bar-gap); }
  .bar { block-size: var(--pos-size-embed-bar-thin); background: var(--pos-color-skeleton); }
  .group.thick .bar { block-size: var(--pos-size-embed-bar-thick); }
  .bar.short { inline-size: 87.5%; }
  ${GLYPH_STYLES}
`;

// Shopify's image: three thick lines, then two thin ones, then two more. The second line of each group is shorter.
const EMBED_GROUPS: readonly { readonly isThick: boolean; readonly lines: readonly boolean[] }[] = [
  { isThick: true, lines: [false, true, false] },
  { isThick: false, lines: [false, true] },
  { isThick: false, lines: [false, false] },
];

/** A document frame. Shopify's image draws the same skeleton page whatever `src` and `type` say, so the preview does too. */
export class SEmbedElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-embed",
    props: {
      ...SIZE_PROPS,
      accessibilityLabel: { type: "string" },
      src: { type: "string" },
      type: { type: "keyword", values: ["application/pdf", "text/html", "text/plain"] },
    },
    events: [],
    slots: [],
  };

  static readonly styles = EMBED_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const groups = EMBED_GROUPS.map(({ isThick, lines }) =>
      createElementWith("div", isThick ? "group thick" : "group", ...lines.map((isShort) => createElementWith("div", isShort ? "bar short" : "bar"))),
    );
    root.append(createElementWith("div", "paper", createElementWith("div", "printer", createGlyph(readIconDrawing("print"))), createElementWith("div", "bars", ...groups)));
  }

  protected describeHost(): string[] {
    return describeSize(this.getPropValues());
  }

  protected renderContent(): void {
    const label = readText(this.getPropValue("accessibilityLabel"));
    this.setAttribute("role", "img");
    if (label === undefined) this.removeAttribute("aria-label");
    else this.setAttribute("aria-label", label);
  }
}

const QR_QUIET_ZONE_MODULES = 4;
const QR_DEFAULT_LABEL = "QR code";

const QR_STYLES = `
  :host { display: block; inline-size: var(--pos-size-qr-code); aspect-ratio: 1; background: var(--pos-color-qr-light); }
  svg { display: block; inline-size: 100%; block-size: 100%; }
  path { fill: var(--pos-color-text); }
`;

/** Draws the dark modules as one path in a view box that includes the four-module quiet zone around the code. */
export function buildQrSvgPath(content: string): { readonly path: string; readonly size: number } {
  const matrix = encodeQrMatrix(content);
  const commands: string[] = [];
  matrix.forEach((row, y) => {
    row.forEach((isDark, x) => {
      if (isDark) commands.push(`M${x + QR_QUIET_ZONE_MODULES} ${y + QR_QUIET_ZONE_MODULES}h1v1h-1z`);
    });
  });
  return { path: commands.join(""), size: matrix.length + QR_QUIET_ZONE_MODULES * 2 };
}

export class SQrCodeElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-qr-code",
    props: { ...ID_PROP, content: { type: "string" } },
    events: [],
    slots: [],
  };

  static readonly styles = QR_STYLES;

  // The code is drawn from `content` on every update, so there is nothing to build up front.
  protected buildContent(): void {}

  protected renderContent(root: ShadowRoot): void {
    root.querySelector("svg")?.remove();
    this.setAttribute("role", "img");
    this.setAttribute("aria-label", QR_DEFAULT_LABEL);
    const content = readText(this.getPropValue("content"));
    if (content === undefined) return;
    const { path, size } = buildQrSvgPath(content);
    root.append(createSvgElement("svg", { viewBox: `0 0 ${size} ${size}`, "shape-rendering": "crispEdges", "aria-hidden": "true" }, createSvgElement("path", { d: path })));
  }
}
