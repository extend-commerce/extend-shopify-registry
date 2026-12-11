import { CARD_SURFACE_DECLARATIONS } from "./card-surface";
import type { ElementSpec } from "./element-spec";
import { TILE_GLYPH_DRAWING } from "./icon-drawings";
import { createGlyph, GLYPH_STYLES } from "./icon-glyph";
import { PosElement } from "./pos-element";
import { isOn } from "./prop-readers";
import { createElementWith, queryRequired } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

const TILE_STYLES = `
  :host { display: block; font-family: var(--pos-font-family); font-size: var(--pos-font-size-small); line-height: var(--pos-font-line-height); }
  .tile { display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; inline-size: 100%; min-block-size: var(--pos-size-tile-height); margin: 0; padding: var(--pos-size-tile-padding); border: var(--pos-size-tile-border) solid transparent; border-radius: var(--pos-radius-tile); ${CARD_SURFACE_DECLARATIONS.join("; ")}; color: var(--pos-color-text); font: inherit; text-align: start; cursor: pointer; appearance: none; }
  :host([data-tone="accent"]) .tile { background: var(--pos-color-accent-fill); border-color: var(--pos-color-accent-border); color: var(--pos-color-accent-text); }
  .tile:focus-visible { outline: var(--pos-state-focus-width) solid var(--pos-color-action); outline-offset: var(--pos-state-focus-width); }
  .tile:active { opacity: var(--pos-state-pressed-opacity); }
  .top { display: flex; align-items: flex-start; justify-content: space-between; }
  .icon { inline-size: var(--pos-size-tile-icon); block-size: var(--pos-size-tile-icon); color: var(--pos-color-action); }
  .count { min-inline-size: var(--pos-size-badge-height); padding-inline: var(--pos-size-badge-padding-inline); border-radius: var(--pos-radius-pill); background: var(--pos-color-action); color: var(--pos-color-on-action); font-size: var(--pos-font-size-small); font-weight: var(--pos-font-weight-medium); text-align: center; }
  .text { display: flex; flex-direction: column; min-inline-size: 0; }
  .heading { font-size: var(--pos-font-size-tile-heading); font-weight: var(--pos-font-weight-strong); }
  .subheading { font-size: var(--pos-font-size-tile-subheading); color: var(--pos-color-text-secondary); }
  :host([data-tone="accent"]) .subheading { color: inherit; }
  .heading, .subheading { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ${GLYPH_STYLES}
`;

/** The home screen tile. The icon is the app's own on a device, so the preview draws Shopify's placeholder glyph. */
export class STileElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-tile",
    props: {
      ...ID_PROP,
      disabled: { type: "boolean" },
      heading: { type: "string" },
      subheading: { type: "string" },
      itemCount: { type: "number" },
      tone: { type: "keyword", values: ["accent", "auto", "neutral"], default: "auto" },
    },
    events: ["click"],
    slots: [],
  };

  static readonly styles = TILE_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const icon = createElementWith("span", "icon", createGlyph(TILE_GLYPH_DRAWING));
    const tile = createElementWith(
      "button",
      "tile",
      createElementWith("span", "top", icon, createElementWith("span", "count")),
      createElementWith("span", "text", createElementWith("span", "heading"), createElementWith("span", "subheading")),
    );
    tile.setAttribute("type", "button");
    root.append(tile);
    this.addEventListener("click", (event) => this.blockWhenDisabled(event));
  }

  protected describeHost(): string[] {
    return isOn(this.getPropValue("disabled")) ? ["opacity: var(--pos-state-disabled-opacity)", "pointer-events: none"] : [];
  }

  protected renderContent(root: ShadowRoot): void {
    const { heading, subheading, itemCount, tone, disabled } = this.getPropValues();
    this.dataset.tone = tone === "accent" ? "accent" : "neutral";
    queryRequired(root, ".heading").textContent = typeof heading === "string" ? heading : "";
    const subheadingElement = queryRequired(root, ".subheading");
    subheadingElement.textContent = typeof subheading === "string" ? subheading : "";
    subheadingElement.hidden = typeof subheading !== "string";
    const count = queryRequired(root, ".count");
    const hasCount = typeof itemCount === "number" && itemCount > 0;
    count.textContent = hasCount ? String(itemCount) : "";
    count.hidden = !hasCount;
    queryRequired<HTMLButtonElement>(root, ".tile").disabled = isOn(disabled);
  }

  private blockWhenDisabled(event: Event): void {
    if (!isOn(this.getPropValue("disabled"))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
