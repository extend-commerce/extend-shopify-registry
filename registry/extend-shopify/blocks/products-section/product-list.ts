import { formatProductCount, type ProductPick } from "./product-picks";

export const PRODUCT_PAGE_SIZE = 10;

export function filterProductPicks(products: readonly ProductPick[], search: string): ProductPick[] {
  const term = search.trim().toLowerCase();
  if (term === "") return [...products];
  return products.filter((product) => `${product.title} ${product.variantTitles.join(" ")}`.toLowerCase().includes(term));
}

export function getProductPageCount(count: number): number {
  return Math.max(1, Math.ceil(count / PRODUCT_PAGE_SIZE));
}

/** Keeps the page inside the rows that exist, so removing the last row of a page does not leave an empty page. */
export function clampProductPage(page: number, count: number): number {
  return Math.min(Math.max(1, page), getProductPageCount(count));
}

export function getProductPage(products: readonly ProductPick[], page: number): ProductPick[] {
  const start = (clampProductPage(page, products.length) - 1) * PRODUCT_PAGE_SIZE;
  return products.slice(start, start + PRODUCT_PAGE_SIZE);
}

export function formatProductPageLabel(page: number, pageCount: number): string {
  return `${formatProductCount(page)} of ${formatProductCount(pageCount)}`;
}
