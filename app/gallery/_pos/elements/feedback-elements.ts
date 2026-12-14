import type { ElementSpec } from "./element-spec";
import { BANNER_GLYPH_DRAWINGS, readIconDrawing, type IconDrawing } from "./icon-drawings";
import { createGlyph, GLYPH_STYLES } from "./icon-glyph";
import { PosElement } from "./pos-element";
import { createElementWith, createSlot, hasAssignedContent, queryRequired } from "./shadow-dom";
import { ID_PROP } from "./shared-specs";

const BADGE_STYLES = `
  :host { display: inline-flex; align-items: center; box-sizing: border-box; block-size: var(--pos-size-badge-height); padding-inline: var(--pos-size-badge-padding-inline) !important; border-radius: var(--pos-radius-pill); font-family: var(--pos-font-family); font-size: var(--pos-font-size-small); font-weight: var(--pos-font-weight-medium); line-height: 1; white-space: nowrap; }
`;

/** A tone name as the colour tokens spell it. `auto` is neutral, as in Shopify's other surfaces. */
function readBadgeTone(value: unknown): string {
  return typeof value === "string" && value !== "auto" ? value : "neutral";
}

export class SBadgeElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-badge",
    props: {
      ...ID_PROP,
      tone: { type: "keyword", values: ["auto", "caution", "critical", "info", "neutral", "success", "warning"], default: "auto" },
    },
    events: [],
    slots: [],
  };

  static readonly styles = BADGE_STYLES;

  protected describeHost(): string[] {
    const tone = readBadgeTone(this.getPropValue("tone"));
    return [`background: var(--pos-color-${tone}-fill)`, `color: var(--pos-color-${tone}-text)`];
  }
}

type BannerTone = "success" | "info" | "warning" | "critical";

interface BannerLook {
  readonly fill: string;
  readonly glyph: IconDrawing;
  readonly glyphColor: string;
}

const BANNER_LOOKS: Readonly<Record<BannerTone, BannerLook>> = {
  success: { fill: "success-fill", glyph: readIconDrawing("check-circle-filled"), glyphColor: "success-text" },
  info: { fill: "info-fill", glyph: BANNER_GLYPH_DRAWINGS.info, glyphColor: "info-text" },
  warning: { fill: "warning-fill", glyph: BANNER_GLYPH_DRAWINGS.alert, glyphColor: "warning-text" },
  critical: { fill: "critical-fill", glyph: BANNER_GLYPH_DRAWINGS.alert, glyphColor: "critical-text" },
};

function readBannerTone(value: unknown): BannerTone {
  return value === "success" || value === "warning" || value === "critical" ? value : "info";
}

const BANNER_STYLES = `
  :host { display: block; border-radius: var(--pos-radius-banner); font-family: var(--pos-font-family); font-size: var(--pos-font-size-small); line-height: var(--pos-font-line-height); color: var(--pos-color-text); }
  .banner { display: flex; align-items: center; gap: var(--pos-size-banner-inset); padding: var(--pos-space-small) var(--pos-size-banner-inset); }
  .icon { flex-shrink: 0; inline-size: var(--pos-size-banner-icon); block-size: var(--pos-size-banner-icon); }
  .text { flex: 1; min-inline-size: 0; }
  .heading { font-weight: var(--pos-font-weight-regular); }
  ${GLYPH_STYLES}
`;

/** A tone message with an optional action. The template hides it with the `hidden` property, as the types say. */
export class SBannerElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-banner",
    props: {
      ...ID_PROP,
      heading: { type: "string" },
      hidden: { type: "boolean" },
      tone: { type: "keyword", values: ["auto", "critical", "info", "success", "warning"], default: "auto" },
    },
    events: [],
    slots: ["primary-action"],
  };

  static readonly styles = BANNER_STYLES;

  protected buildContent(root: ShadowRoot): void {
    const bodySlot = createSlot();
    const actionSlot = createSlot("primary-action");
    root.append(
      createElementWith(
        "div",
        "banner",
        createElementWith("span", "icon"),
        createElementWith("div", "text", createElementWith("div", "heading"), createElementWith("div", "body", bodySlot), createElementWith("div", "action", actionSlot)),
      ),
    );
    bodySlot.addEventListener("slotchange", () => this.requestUpdate());
  }

  protected describeHost(): string[] {
    const look = BANNER_LOOKS[readBannerTone(this.getPropValue("tone"))];
    return [`background: var(--pos-color-${look.fill})`];
  }

  protected renderContent(root: ShadowRoot): void {
    const look = BANNER_LOOKS[readBannerTone(this.getPropValue("tone"))];
    const icon = queryRequired(root, ".icon");
    icon.style.color = `var(--pos-color-${look.glyphColor})`;
    icon.replaceChildren(createGlyph(look.glyph));
    const heading = this.getPropValue("heading");
    const headingElement = queryRequired(root, ".heading");
    headingElement.textContent = typeof heading === "string" ? heading : "";
    headingElement.hidden = typeof heading !== "string";
    queryRequired(root, ".body").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot:not([name])"));
    queryRequired(root, ".action").hidden = !hasAssignedContent(queryRequired<HTMLSlotElement>(root, "slot[name=primary-action]"));
  }
}

const SPINNER_BAR_COUNT = 3;
// Each bar's moving segment starts at a different place, so the three never line up, as in Shopify's image.
const SPINNER_BAR_DELAYS = ["0s", "-0.4s", "-0.8s"];

const SPINNER_STYLES = `
  :host { display: flex; flex-direction: column; gap: calc(var(--pos-size-spinner-gap) - var(--pos-size-spinner-bar-height)); inline-size: var(--pos-size-spinner-width); margin-inline: auto !important; }
  .bar { position: relative; overflow: hidden; block-size: var(--pos-size-spinner-bar-height); border-radius: var(--pos-radius-pill); background: var(--pos-color-spinner-track); }
  .bar i { position: absolute; inset-block: 0; inline-size: 35%; border-radius: var(--pos-radius-pill); background: var(--pos-color-spinner-segment); animation: slide var(--pos-motion-loading-duration) ease-in-out infinite alternate; }
  @keyframes slide { from { inset-inline-start: 0; } to { inset-inline-start: 65%; } }
`;

export class SSpinnerElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-spinner",
    props: { ...ID_PROP, accessibilityLabel: { type: "string" } },
    events: [],
    slots: [],
  };

  static readonly styles = SPINNER_STYLES;

  protected buildContent(root: ShadowRoot): void {
    for (let index = 0; index < SPINNER_BAR_COUNT; index += 1) {
      const segment = document.createElement("i");
      segment.style.animationDelay = SPINNER_BAR_DELAYS[index] ?? "0s";
      root.append(createElementWith("span", "bar", segment));
    }
  }

  protected renderContent(): void {
    const label = this.getPropValue("accessibilityLabel");
    this.setAttribute("role", "progressbar");
    if (typeof label === "string") this.setAttribute("aria-label", label);
    else this.removeAttribute("aria-label");
  }
}
