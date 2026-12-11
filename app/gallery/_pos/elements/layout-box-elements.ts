import { describePadding, describeSize, resolvePadding, toSpaceValue } from "./box-model";
import { CARD_CONTAINER_TAGS, CARD_SURFACE_DECLARATIONS } from "./card-surface";
import type { ElementSpec } from "./element-spec";
import { PosElement } from "./pos-element";
import { findEnclosingElement } from "./shadow-dom";
import { GAP_PROP, ID_PROP, PADDING_PROPS, SINGLE_GAP_PROP, SIZE_PROPS } from "./shared-specs";

const ALIGNMENT_MODIFIERS = ["first", "last", "safe", "unsafe"];
const DISTRIBUTION_VALUES = ["space-around", "space-between", "space-evenly"];

function hasPadding(values: Record<string, unknown>): boolean {
  return Object.values(resolvePadding(values)).some((keyword) => keyword !== undefined && keyword !== "none");
}

export class SBoxElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-box",
    props: { ...ID_PROP, ...SIZE_PROPS, ...PADDING_PROPS },
    events: [],
    slots: [],
  };

  // Shopify's box image draws a padded box as a raised card, while its block image draws the same kind of box
  // as plain content inside the block's own card. So a padded box is a card unless it already sits inside one.
  protected describeHost(): string[] {
    const values = this.getPropValues();
    const isCard = hasPadding(values) && findEnclosingElement(this, CARD_CONTAINER_TAGS) === null;
    return [...describeSize(values), ...describePadding(values), ...(isCard ? [...CARD_SURFACE_DECLARATIONS, "border-radius: var(--pos-radius-box)"] : [])];
  }
}

export class SScrollBoxElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-scroll-box",
    props: { ...ID_PROP, ...SIZE_PROPS, ...PADDING_PROPS },
    events: [],
    slots: [],
  };

  // A scrolling box shows no scrollbar in Shopify's images.
  static readonly styles = ":host { overflow: auto; scrollbar-width: none; overscroll-behavior: contain; }";

  protected describeHost(): string[] {
    const values = this.getPropValues();
    return [...describeSize(values), ...describePadding(values)];
  }
}

function describeGap(values: Record<string, unknown>): string[] {
  const [inlineGap, blockGap = inlineGap] = typeof values.gap === "string" ? values.gap.split(/\s+/) : [];
  const columnGap = typeof values.columnGap === "string" ? values.columnGap : inlineGap;
  const rowGap = typeof values.rowGap === "string" ? values.rowGap : blockGap;
  return [
    ...(columnGap ? [`column-gap: ${toSpaceValue(columnGap)}`] : []),
    ...(rowGap ? [`row-gap: ${toSpaceValue(rowGap)}`] : []),
  ];
}

function describeAlignment(values: Record<string, unknown>): string[] {
  const properties = [
    ["alignItems", "align-items"],
    ["alignContent", "align-content"],
    ["justifyContent", "justify-content"],
  ] as const;
  return properties.flatMap(([name, property]) => (typeof values[name] === "string" ? [`${property}: ${values[name]}`] : []));
}

export class SStackElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-stack",
    props: {
      ...ID_PROP,
      ...SIZE_PROPS,
      ...PADDING_PROPS,
      direction: { type: "keyword", values: ["block", "inline"], default: "block" },
      gap: GAP_PROP,
      columnGap: SINGLE_GAP_PROP,
      rowGap: SINGLE_GAP_PROP,
      alignItems: { type: "keyword", values: ["baseline", "center", "end", "normal", "start", "stretch"], modifiers: ALIGNMENT_MODIFIERS, maxParts: 2 },
      alignContent: {
        type: "keyword",
        values: ["baseline", "center", "end", "normal", "start", "stretch", ...DISTRIBUTION_VALUES],
        modifiers: ALIGNMENT_MODIFIERS,
        maxParts: 2,
      },
      justifyContent: {
        type: "keyword",
        values: ["center", "end", "normal", "start", "stretch", ...DISTRIBUTION_VALUES],
        modifiers: ["safe", "unsafe"],
        maxParts: 2,
      },
    },
    events: [],
    slots: [],
  };

  protected describeHost(): string[] {
    const values = this.getPropValues();
    const isInline = values.direction === "inline";
    return [
      "display: flex",
      `flex-direction: ${isInline ? "row" : "column"}`,
      // Shopify's types say an inline stack wraps when it runs out of room.
      ...(isInline ? ["flex-wrap: wrap"] : []),
      ...describeSize(values),
      ...describePadding(values),
      ...describeGap(values),
      ...describeAlignment(values),
    ];
  }
}

export class SDividerElement extends PosElement {
  static readonly spec: ElementSpec = {
    tag: "s-divider",
    props: { ...ID_PROP, direction: { type: "keyword", values: ["block", "inline"], default: "inline" } },
    events: [],
    slots: [],
  };

  protected describeHost(): string[] {
    const isVertical = this.getPropValue("direction") === "block";
    return [
      "background: var(--pos-color-border)",
      "flex-shrink: 0",
      isVertical ? "inline-size: var(--pos-size-divider)" : "block-size: var(--pos-size-divider)",
      ...(isVertical ? ["align-self: stretch"] : []),
    ];
  }
}
