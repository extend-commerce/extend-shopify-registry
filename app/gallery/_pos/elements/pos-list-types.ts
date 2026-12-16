import type {} from "@shopify/ui-extensions/point-of-sale";

// Shopify's public entry exports no list types, so they are read from the element's own property types.
type PosListElementProps = HTMLElementTagNameMap["s-pos-list"];

export type PosListTemplates = NonNullable<PosListElementProps["itemTemplates"]>;
export type PosListRow = NonNullable<PosListElementProps["rows"]>[number];
export type PosListItemTemplate = PosListTemplates["templates"][number];
export type PosListTemplateNode = PosListItemTemplate["children"][number];

type ElementNode = Extract<PosListTemplateNode, { kind: "element" }>;
export type PosListTemplateProp = NonNullable<ElementNode["props"]>[string];
export type PosListTemplateSegment = Extract<PosListTemplateProp, { kind: "segments" }>["segments"][number];
