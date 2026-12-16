// One tag, or a few that Shopify shows together, drawn the way Shopify's docs example draws it.

export interface TagSample {
  /** The heading of the comparison. */
  readonly name: string;
  /** Every POS tag this comparison covers. */
  readonly tags: readonly string[];
  /** The docs example behind the screenshot, relative to the components folder of the pinned commit. Absent when Shopify has none. */
  readonly example?: string;
  /** The file name of Shopify's screenshot in its screenshots folder. Absent when Shopify has none. */
  readonly screenshot?: string;
  /** How the drawn markup differs from Shopify's example, and why. Absent when it is the example as written. */
  readonly note?: string;
  /** Shrinks the sample to its content and centres it, as Shopify's images do for content without a natural width. */
  readonly isCentered?: boolean;
  /** Points between the canvas edge and the sample. Shopify's images use 80, except the s-image one. */
  readonly insetInline?: number;
  /** A selector for an element the page opens with `show()`, since Shopify's image shows it open. */
  readonly opens?: string;
  readonly html: string;
}
