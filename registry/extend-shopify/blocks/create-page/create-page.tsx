"use client";

import { type ReactNode, useRef, useState } from "react";

import { useElementId } from "@/registry/extend-shopify/hooks/use-wc";
import { useSaveBarForm } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { SaveBar } from "@/registry/extend-shopify/ui/save-bar";

import { type ProductPick } from "../products-section/product-picks";
import { ProductsSection } from "../products-section/products-section";

import {
  EMPTY_CREATE_PRICE_LIST,
  mergeKnownProducts,
  productsForIds,
  readCreateSaveFailure,
  toCreatePriceListDraft,
  validateCreatePriceList,
  withCreateTimeout,
  type CreatePriceListDraft,
  type CreatePriceListFields,
  type CreateSaveFailure,
} from "./create-price-list";
import { DetailsSection, FooterHelp, PricingSection } from "./create-page-sections";
import { CreateFailedBanner, CreateUnfinishedBanner } from "./create-page-states";

export type CreatePageProps = {
  /** Where the breadcrumb goes: the list page. */
  backHref: string;
  learnMoreHref?: string;
  /** The draft the form opens with. Give the page a `key` when another draft should start over. */
  fields?: CreatePriceListFields;
  products?: readonly ProductPick[];
  /**
   * Creates the price list on your backend. Reject when the create fails.
   * A request that is still going after 10 seconds is treated as unfinished: the page keeps every
   * value and does not say that nothing was created, because the request may still land.
   */
  onCreate: (draft: CreatePriceListDraft) => Promise<void>;
  /** Called after a create that finished. Open the new price list from here. */
  onCreated: (draft: CreatePriceListDraft) => void;
};

function PageShell({ backHref, children }: { backHref: string; children: ReactNode }) {
  return (
    <s-page heading="Create price list">
      <s-link slot="breadcrumb-actions" href={backHref}>
        Price lists
      </s-link>
      {children}
    </s-page>
  );
}

function useCreateForm({
  fields,
  products,
  onCreate,
  onCreated,
}: {
  fields: CreatePriceListFields;
  products: readonly ProductPick[];
  onCreate: CreatePageProps["onCreate"];
  onCreated: CreatePageProps["onCreated"];
}) {
  const saveBarId = useElementId("create-price-list-save-bar");
  const [knownProducts, setKnownProducts] = useState(products);
  const [productsGeneration, setProductsGeneration] = useState(0);
  const [saveFailure, setSaveFailure] = useState<CreateSaveFailure | "none">("none");
  const knownProductsRef = useRef(knownProducts);
  knownProductsRef.current = knownProducts;
  const form = useSaveBarForm({
    saveBarId,
    savedValues: fields,
    validate: validateCreatePriceList,
    onSave: async (values) => {
      const draft = toCreatePriceListDraft(values, knownProductsRef.current);
      try {
        await withCreateTimeout(onCreate(draft));
      } catch (error) {
        setSaveFailure(readCreateSaveFailure(error));
        throw error;
      }
      setSaveFailure("none");
      setProductsGeneration((generation) => generation + 1);
      shopify.toast.show("Price list created");
      onCreated(draft);
    },
  });

  function applyProducts(next: ProductPick[]): void {
    setKnownProducts((current) => mergeKnownProducts(current, next));
    form.setValue("productIds", next.map((product) => product.id));
  }

  function discard(): void {
    form.discard();
    setSaveFailure("none");
    setProductsGeneration((generation) => generation + 1);
  }

  async function save(): Promise<void> {
    setSaveFailure("none");
    await form.save();
  }

  return {
    saveBarId,
    form,
    displayedProducts: productsForIds(form.values.productIds, knownProducts),
    productsGeneration,
    saveFailure,
    applyProducts,
    discard,
    save,
  };
}

export function CreatePage({
  backHref,
  learnMoreHref,
  fields = EMPTY_CREATE_PRICE_LIST,
  products = [],
  onCreate,
  onCreated,
}: CreatePageProps) {
  const editor = useCreateForm({ fields, products, onCreate, onCreated });
  const fieldProps = {
    values: editor.form.values,
    errors: editor.form.errors,
    onChange: editor.form.setValue,
    onBlur: editor.form.markTouched,
    registerField: editor.form.registerField,
  };

  return (
    <PageShell backHref={backHref}>
      <SaveBar id={editor.saveBarId} isSaving={editor.form.isSaving} onSave={editor.save} onDiscard={editor.discard} />
      {editor.saveFailure === "failed" && <CreateFailedBanner onRetry={editor.save} />}
      {editor.saveFailure === "unfinished" && <CreateUnfinishedBanner onRetry={editor.save} />}
      <DetailsSection {...fieldProps} />
      <PricingSection {...fieldProps} />
      <ProductsSection
        key={editor.productsGeneration}
        products={editor.displayedProducts}
        onProductsChange={editor.applyProducts}
      />
      {learnMoreHref && <FooterHelp learnMoreHref={learnMoreHref} />}
    </PageShell>
  );
}
