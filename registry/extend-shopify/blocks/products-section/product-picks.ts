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

export type ProductChangeCounts = {
  addedCount: number;
  removedCount: number;
  variantsChangedCount: number;
};

export type ProductChange = { kind: "unchanged" } | ({ kind: "changed"; products: ProductPick[] } & ProductChangeCounts);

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

function dedupeById(products: readonly ProductPick[]): ProductPick[] {
  const seenIds = new Set<string>();
  return products.filter((product) => {
    if (seenIds.has(product.id)) return false;
    seenIds.add(product.id);
    return true;
  });
}

function hasSameVariants(first: ProductPick, second: ProductPick): boolean {
  const secondIds = new Set(second.variantIds);
  return (
    first.variantIds.length === secondIds.size &&
    first.variantIds.every((id) => secondIds.has(id)) &&
    first.variantTitles.join("\n") === second.variantTitles.join("\n")
  );
}

/**
 * Takes the picker's result as the new list. The picker opens with the current products ticked
 * (`selectionIds`), so what comes back is the whole selection: an unticked product is gone and a
 * product with other variants ticked has new variants. Products that stay keep their place.
 * New products go last. `undefined` is a cancel and leaves the list alone, while `[]` empties it.
 * Past `maxCount`, further new products are left out.
 */
export function applyProductPicks(
  current: readonly ProductPick[],
  picked: readonly ProductPick[] | undefined,
  maxCount?: number,
): ProductChange {
  if (picked === undefined) return { kind: "unchanged" };
  const pickedById = new Map(dedupeById(picked).map((product) => [product.id, product]));
  const currentIds = new Set(current.map((product) => product.id));
  const kept = current.flatMap((product) => {
    const next = pickedById.get(product.id);
    return next ? [{ before: product, after: next }] : [];
  });
  const newProducts = [...pickedById.values()].filter((product) => !currentIds.has(product.id));
  const room = maxCount === undefined ? newProducts.length : Math.max(0, maxCount - kept.length);
  const added = newProducts.slice(0, room);
  const counts: ProductChangeCounts = {
    addedCount: added.length,
    removedCount: current.length - kept.length,
    variantsChangedCount: kept.filter(({ before, after }) => !hasSameVariants(before, after)).length,
  };
  if (counts.addedCount + counts.removedCount + counts.variantsChangedCount === 0) return { kind: "unchanged" };
  return { kind: "changed", products: [...kept.map(({ after }) => after), ...added], ...counts };
}

function pluralizeProduct(count: number): string {
  return `${formatProductCount(count)} ${count === 1 ? "product" : "products"}`;
}

function removedClause(removedCount: number, hasAddedClause: boolean): string {
  return hasAddedClause ? `${formatProductCount(removedCount)} removed` : `${pluralizeProduct(removedCount)} removed`;
}

function variantsClause(variantsChangedCount: number, isFirstClause: boolean): string {
  return `${isFirstClause ? "Variants" : "variants"} changed on ${pluralizeProduct(variantsChangedCount)}`;
}

/** The sentence under the Products heading after the picker closes. It never says the change was saved. */
export function describeProductChanges({ addedCount, removedCount, variantsChangedCount }: ProductChangeCounts): string {
  const clauses = [
    ...(addedCount > 0 ? [`${pluralizeProduct(addedCount)} added`] : []),
    ...(removedCount > 0 ? [removedClause(removedCount, addedCount > 0)] : []),
    ...(variantsChangedCount > 0 ? [variantsClause(variantsChangedCount, addedCount + removedCount === 0)] : []),
  ];
  return clauses.join(", ");
}

export function formatSelectionLabel(count: number, maxCount: number): string {
  return `${formatProductCount(count)} of ${formatProductCount(maxCount)} selected`;
}
