"use client";

import { Fragment, useRef, useState } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { clampProductPage, filterProductPicks, formatProductPageLabel, getProductPage, getProductPageCount } from "./product-list";
import {
  applyProductPicks,
  describeProductChanges,
  formatProductCount,
  formatSelectionLabel,
  toProductPick,
  toSelectionIds,
  type ProductPick,
} from "./product-picks";

export type ProductsSectionProps = {
  products: readonly ProductPick[];
  /** The parent stores the list and marks its form dirty. This section does not save. */
  onProductsChange: (products: ProductPick[]) => void;
  /**
   * When set, the picker allows at most this many products and the badge reads “3 of 10 selected”.
   * Omit it to let the merchant add as many as the shop has.
   */
  maxCount?: number;
};

function ProductSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLElementTagNameMap["s-search-field"]>(null);
  useWcEvent(ref, "input", () => onChange(ref.current?.value ?? ""));
  useWcProperty(ref, "s-search-field", "value", value);
  return (
    <s-search-field
      ref={ref}
      label="Search products"
      labelAccessibilityVisibility="exclusive"
      placeholder="Search products"
    />
  );
}

function ProductRow({ product, onRemove }: { product: ProductPick; onRemove: () => void }) {
  const variantLine = product.variantTitles.join(", ");
  return (
    <s-grid gridTemplateColumns="1fr auto" alignItems="center" gap="base">
      <s-box>
        <s-text>{product.title}</s-text>
        {variantLine !== "" && <s-paragraph color="subdued">{variantLine}</s-paragraph>}
      </s-box>
      <s-button
        icon="x"
        tone="neutral"
        variant="tertiary"
        accessibilityLabel={`Remove ${product.title} from this price list`}
        onClick={onRemove}
      />
    </s-grid>
  );
}

function EmptyProducts({ onAdd, isPickerOpen }: { onAdd: () => void; isPickerOpen: boolean }) {
  return (
    <s-empty-state heading="No products on this price list">
      <s-text slot="subheading">Add the products this price list applies to</s-text>
      <s-button slot="secondary-actions" variant="secondary" disabled={isPickerOpen} onClick={onAdd}>
        Add products
      </s-button>
    </s-empty-state>
  );
}

function NoMatchingProducts({ onClearSearch }: { onClearSearch: () => void }) {
  return (
    <s-empty-state heading="No products match that search">
      <s-icon slot="graphic" type="search" />
      <s-text slot="subheading">Try a different search term</s-text>
      <s-button slot="secondary-actions" variant="secondary" onClick={onClearSearch}>
        Clear search
      </s-button>
    </s-empty-state>
  );
}

function PickerErrorBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <s-banner tone="critical" heading="Products couldn’t be added">
      Try again
      <s-button slot="secondary-actions" onClick={onRetry}>
        Retry
      </s-button>
    </s-banner>
  );
}

function ProductPages({
  products,
  page,
  onPageChange,
  onRemove,
}: {
  products: readonly ProductPick[];
  page: number;
  onPageChange: (page: number) => void;
  onRemove: (productId: string) => void;
}) {
  const pageCount = getProductPageCount(products.length);
  const rows = getProductPage(products, page);
  return (
    <s-stack gap="base">
      {rows.map((product, index) => (
        <Fragment key={product.id}>
          {index > 0 && <s-divider />}
          <ProductRow product={product} onRemove={() => onRemove(product.id)} />
        </Fragment>
      ))}
      {pageCount > 1 && (
        <s-stack direction="inline" gap="base" alignItems="center">
          <s-button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Show previous
          </s-button>
          <s-text>{formatProductPageLabel(page, pageCount)}</s-text>
          <s-button disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            Show next
          </s-button>
        </s-stack>
      )}
    </s-stack>
  );
}

function selectionBadge(count: number, maxCount: number | undefined): string {
  return maxCount === undefined ? formatProductCount(count) : formatSelectionLabel(count, maxCount);
}

export function ProductsSection({ products, onProductsChange, maxCount }: ProductsSectionProps) {
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [hasPickerFailed, setHasPickerFailed] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const matchingProducts = filterProductPicks(products, search);
  const page = clampProductPage(requestedPage, matchingProducts.length);

  async function addProducts(): Promise<void> {
    if (isPickerOpen) return;
    setIsPickerOpen(true);
    setHasPickerFailed(false);
    try {
      // undefined means the merchant cancelled. The picker opens with the current products ticked, so a
      // result is the whole new list. multiple is true unless the parent set a cap.
      const selected = await shopify.resourcePicker({
        type: "product",
        action: "add",
        multiple: maxCount ?? true,
        selectionIds: toSelectionIds(products),
      });
      const outcome = applyProductPicks(
        products,
        selected === undefined ? undefined : selected.map((product) => toProductPick(product)),
        maxCount,
      );
      if (outcome.kind === "unchanged") return;
      onProductsChange(outcome.products);
      setNotice(describeProductChanges(outcome));
    } catch {
      setHasPickerFailed(true);
    } finally {
      setIsPickerOpen(false);
    }
  }

  function removeProduct(productId: string): void {
    onProductsChange(products.filter((product) => product.id !== productId));
    setNotice(null);
  }

  return (
    <s-section heading="Products">
      {products.length > 0 && <s-badge slot="accessory">{selectionBadge(products.length, maxCount)}</s-badge>}
      {products.length > 0 && (
        <s-button slot="secondary-actions" disabled={isPickerOpen} onClick={() => void addProducts()}>
          Add products
        </s-button>
      )}
      {hasPickerFailed && <PickerErrorBanner onRetry={() => void addProducts()} />}
      {notice && <s-paragraph>{notice}</s-paragraph>}
      {products.length === 0 ? (
        <EmptyProducts onAdd={() => void addProducts()} isPickerOpen={isPickerOpen} />
      ) : (
        <s-stack gap="base">
          <ProductSearchField
            value={search}
            onChange={(value) => {
              setSearch(value);
              setRequestedPage(1);
            }}
          />
          {matchingProducts.length === 0 ? (
            <NoMatchingProducts onClearSearch={() => setSearch("")} />
          ) : (
            <ProductPages products={matchingProducts} page={page} onPageChange={setRequestedPage} onRemove={removeProduct} />
          )}
        </s-stack>
      )}
    </s-section>
  );
}
