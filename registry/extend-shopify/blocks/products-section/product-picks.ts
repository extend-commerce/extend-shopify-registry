export type ProductPick = {
  id: string;
  title: string;
  variantIds: string[];
  variantTitles: string[];
};

/** The fields `shopify.resourcePicker` returns that this section reads. The rest of the product stays with Shopify. */
export type PickedProductResource = {
  id: string;
  title: string;
  hasOnlyDefaultVariant: boolean;
  variants: readonly { id?: string; title?: string | null }[];
};

export type ProductSelectionId = { id: string; variants?: { id: string }[] };

export type ProductMerge =
  | { kind: "unchanged" }
  | { kind: "merged"; products: ProductPick[]; addedCount: number; alreadyThereCount: number };

const DEFAULT_VARIANT_TITLE = "Default Title";

const countFormatter = new Intl.NumberFormat("en-US");

export function formatProductCount(count: number): string {
  return countFormatter.format(count);
}

export function toProductPick(product: PickedProductResource): ProductPick {
  const variantIds = product.variants.flatMap((variant) => (variant.id ? [variant.id] : []));
  const variantTitles = product.hasOnlyDefaultVariant
    ? []
    : product.variants.flatMap((variant) =>
        variant.title && variant.title !== DEFAULT_VARIANT_TITLE ? [variant.title] : [],
      );
  return { id: product.id, title: product.title, variantIds, variantTitles };
}

export function toSelectionIds(products: readonly ProductPick[]): ProductSelectionId[] {
  return products.map((product) =>
    product.variantIds.length === 0
      ? { id: product.id }
      : { id: product.id, variants: product.variantIds.map((id) => ({ id })) },
  );
}

/**
 * Unions the picker's selection into the list. `undefined` is a cancel and leaves the list alone.
 * Products already on the list are not added again. Past `maxCount`, further new products are left out.
 */
export function mergeProductPicks(
  current: readonly ProductPick[],
  picked: readonly ProductPick[] | undefined,
  maxCount?: number,
): ProductMerge {
  if (picked === undefined) return { kind: "unchanged" };
  const currentIds = new Set(current.map((product) => product.id));
  const seenIds = new Set(currentIds);
  const additions: ProductPick[] = [];
  let alreadyThereCount = 0;
  for (const product of picked) {
    if (seenIds.has(product.id)) {
      if (currentIds.has(product.id)) alreadyThereCount += 1;
      continue;
    }
    seenIds.add(product.id);
    additions.push(product);
  }
  const room = maxCount === undefined ? additions.length : Math.max(0, maxCount - current.length);
  const accepted = additions.slice(0, room);
  if (accepted.length === 0 && alreadyThereCount === 0) return { kind: "unchanged" };
  return {
    kind: "merged",
    products: [...current, ...accepted],
    addedCount: accepted.length,
    alreadyThereCount,
  };
}

function addedSentence(addedCount: number): string {
  const noun = addedCount === 1 ? "product" : "products";
  return `${formatProductCount(addedCount)} ${noun} added`;
}

function alreadyThereSentence(alreadyThereCount: number): string {
  const verb = alreadyThereCount === 1 ? "was" : "were";
  return `${formatProductCount(alreadyThereCount)} ${verb} already on the list`;
}

/** One sentence has no period. Two sentences each end with one. */
export function describeProductMerge(addedCount: number, alreadyThereCount: number): string {
  const sentences = [
    ...(addedCount > 0 ? [addedSentence(addedCount)] : []),
    ...(alreadyThereCount > 0 ? [alreadyThereSentence(alreadyThereCount)] : []),
  ];
  if (sentences.length === 0) return "";
  if (sentences.length === 1) return sentences[0];
  return `${sentences[0]}. ${sentences[1]}.`;
}

export function formatSelectionLabel(count: number, maxCount: number): string {
  return `${formatProductCount(count)} of ${formatProductCount(maxCount)} selected`;
}
