import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { ID_PROP } from "./shared-specs";

const FIRST_HEADING_LEVEL = 2;
const LAST_HEADING_LEVEL = 4;

const TONE_TEXT_COLORS: Record<string, string> = {
  neutral: "var(--pos-color-neutral-text)",
  info: "var(--pos-color-info-text)",
  success: "var(--pos-color-success-text)",
  warning: "var(--pos-color-warning-text)",
  critical: "var(--pos-color-critical-text)",
  caution: "var(--pos-color-caution-text)",
};

const COLOR_KEYWORD_TEXT_COLORS: Record<string, string> = {
  subdued: "var(--pos-color-text-subdued)",
  base: "var(--pos-color-text)",
  strong: "var(--pos-color-text-strong)",
};

function readParentAcrossShadowRoots(node: Node): Node | null {
  if (node.parentNode instanceof ShadowRoot) return node.parentNode.host;
  return node.parentNode;
}

/** How many `s-section` elements enclose a node. Shopify's heading level follows this depth. */
export function countEnclosingSections(node: Node): number {
  let depth = 0;
  for (let parent = readParentAcrossShadowRoots(node); parent; parent = readParentAcrossShadowRoots(parent)) {
    if (parent instanceof Element && parent.localName === "s-section") depth += 1;
  }
  return depth;
}

export function readHeadingLevel(node: Node): number {
  return Math.min(FIRST_HEADING_LEVEL + countEnclosingSections(node), LAST_HEADING_LEVEL);
}

export class STextElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-text",
    props: {
      ...ID_PROP,
      type: { type: "keyword", values: ["generic", "small", "strong"], default: "generic" },
      color: { type: "keyword", values: ["base", "strong", "subdued"], default: "base" },
      tone: { type: "keyword", values: ["auto", "caution", "critical", "info", "neutral", "success", "warning"], default: "auto" },
    },
    events: [],
    slots: [],
  };

  static readonly styles = ":host { display: inline; font-family: var(--pos-font-family); line-height: var(--pos-font-line-height); }";

  protected describeHost(): string[] {
    const { type, color, tone } = this.getPropValues();
    return [
      `font-size: var(${type === "small" ? "--pos-font-size-small" : "--pos-font-size-body"})`,
      `font-weight: var(${type === "strong" ? "--pos-font-weight-strong" : "--pos-font-weight-regular"})`,
      `color: ${TONE_TEXT_COLORS[String(tone)] ?? COLOR_KEYWORD_TEXT_COLORS[String(color)]}`,
    ];
  }
}

export class SHeadingElement extends PosElement {
  static readonly spec: ElementSpec = { tag: "s-heading", props: { ...ID_PROP }, events: [], slots: [] };

  static readonly styles = ":host { color: var(--pos-color-text); font-family: var(--pos-font-family); line-height: var(--pos-font-line-height); }";

  connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("role", "heading");
    this.setAttribute("aria-level", String(readHeadingLevel(this)));
  }

  protected describeHost(): string[] {
    const level = readHeadingLevel(this);
    return [`font-size: var(--pos-font-size-heading-${level})`, `font-weight: var(--pos-font-weight-heading-${level})`];
  }
}
