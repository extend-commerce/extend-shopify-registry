type EmptyStateIconType = NonNullable<HTMLElementTagNameMap["s-icon"]["type"]>;

export type EmptyStateResource = {
  /** What one item is, in lowercase, like "price list". It words the heading and the create action. */
  singular: string;
  /** What the items are, in lowercase, like "price lists". It words the no matches heading. */
  plural: string;
  /** One sentence under "Create your first ..." that says what shows up here. */
  description?: string;
  icon?: EmptyStateIconType;
};

/** A feature that needs setup before it has anything to show. Every field is the copy the merchant reads. */
export type UnconfiguredFeature = {
  /** The page heading, like "Ledger sync". */
  pageHeading: string;
  /** Names the cause: why nothing shows. */
  heading: string;
  /** Says what the merchant gets once it is set up. */
  description: string;
  /** Names the next step, verb first. */
  actionLabel: string;
  icon?: EmptyStateIconType;
};

export type TableColumnLabel = { label: string; isNumeric?: boolean };
