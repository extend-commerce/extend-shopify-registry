import { KNOWN_POS_ICONS } from "../known-package-surface";
import type { ElementSpec } from "./element-spec";
import { GUESSED_ICON_NAMES, readIconDrawing } from "./icon-drawings";
import { createGlyph, GLYPH_STYLES } from "./icon-glyph";
import { PosElement } from "./pos-element";
import { ID_PROP, SIZE_KEYWORDS } from "./shared-specs";

const TONE_COLORS: Readonly<Record<string, string>> = {
  accent: "var(--pos-color-accent-text)",
  info: "var(--pos-color-info-text)",
  success: "var(--pos-color-success-text)",
  warning: "var(--pos-color-warning-text)",
  critical: "var(--pos-color-critical-text)",
  caution: "var(--pos-color-caution-text)",
  neutral: "var(--pos-color-neutral-text)",
  custom: "currentColor",
};

const COLOR_KEYWORD_COLORS: Readonly<Record<string, string>> = {
  base: "var(--pos-color-text)",
  subdued: "var(--pos-color-text-subdued)",
  strong: "var(--pos-color-text-strong)",
};

const ICON_STYLES = `
  :host { display: inline-block; flex-shrink: 0; vertical-align: middle; }
  ${GLYPH_STYLES}
`;

function readIconSize(value: unknown): string {
  return value === "base" || typeof value !== "string" ? "var(--pos-size-icon)" : `var(--pos-size-icon-${value})`;
}

/** Draws the icon for a name in Shopify's list. A name with no drawing of ours shows a generic glyph and `data-guessed`. */
export class SIconElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-icon",
    props: {
      ...ID_PROP,
      color: { type: "keyword", values: ["base", "strong", "subdued"], default: "base" },
      size: { type: "keyword", values: SIZE_KEYWORDS, default: "base" },
      tone: { type: "keyword", values: ["accent", "auto", "caution", "critical", "custom", "info", "neutral", "success", "warning"], default: "auto" },
      type: { type: "keyword", values: KNOWN_POS_ICONS },
    },
    events: [],
    slots: [],
  };

  static readonly styles = ICON_STYLES;

  // The glyph is drawn from `type` on every update, and an icon has no children.
  protected buildContent(): void {}

  protected describeHost(): string[] {
    const { color, size, tone } = this.getPropValues();
    const toneColor = TONE_COLORS[String(tone)];
    const iconColor = toneColor ?? COLOR_KEYWORD_COLORS[String(color)];
    return [`inline-size: ${readIconSize(size)}`, `block-size: ${readIconSize(size)}`, `color: ${iconColor}`];
  }

  protected renderContent(root: ShadowRoot): void {
    const type = this.getPropValue("type");
    const name = typeof type === "string" ? type : "";
    const isGuessed = name === "" || GUESSED_ICON_NAMES.includes(name);
    this.toggleAttribute("data-guessed", name !== "" && isGuessed);
    root.querySelector(".glyph")?.remove();
    if (name !== "") root.append(createGlyph(readIconDrawing(name)));
  }
}
