export interface NotDrawnValue {
  readonly tag: string;
  readonly prop: string;
  readonly value: string;
  readonly reason: string;
}

/**
 * Values that Shopify's types allow and the previewer cannot draw, each with the reason. The prop and value
 * test lets a value through only when it is listed here, so nothing is skipped without a written reason.
 */
export const NOT_DRAWN: readonly NotDrawnValue[] = [];
