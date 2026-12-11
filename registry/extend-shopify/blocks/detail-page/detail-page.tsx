"use client";

import { type ReactNode } from "react";

import { useElementId } from "@/registry/extend-shopify/hooks/use-wc";
import { useSaveBarForm } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { SaveBar } from "@/registry/extend-shopify/ui/save-bar";

import { CustomersSection } from "./customers-section";
import { LoadErrorBanner, LoadingSection, SaveErrorBanner } from "./detail-page-states";
import { DeleteModal, DetailsSection, FooterHelp, NotesSection, PricingSection, SummarySection } from "./detail-page-sections";
import { validatePriceListFields, type PriceListDetail, type PriceListFields } from "./price-list-detail";

export type DetailPageProps = {
  /** Null while it loads, or when it could not be loaded. */
  priceList: PriceListDetail | null;
  isLoading?: boolean;
  /** Where the breadcrumb goes: the list page. */
  backHref: string;
  learnMoreHref?: string;
  /** Saves to your backend. Reject when the save fails, and the page shows the error and keeps the save bar. */
  onSave: (fields: PriceListFields) => Promise<void>;
  onRetryLoad?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onAddCustomers?: () => void;
  onRemoveCustomer?: (customerId: string) => void;
  onEditNotes?: () => void;
};

function PageShell({ heading, backHref, children }: { heading: string; backHref: string; children: ReactNode }) {
  return (
    <s-page heading={heading}>
      <s-link slot="breadcrumb-actions" href={backHref}>
        Price lists
      </s-link>
      {children}
    </s-page>
  );
}

// Give it a key that changes with the price list, so the form starts over when another one loads.
function PriceListEditor({
  priceList,
  backHref,
  learnMoreHref,
  onSave,
  onDuplicate,
  onDelete,
  onAddCustomers,
  onRemoveCustomer,
  onEditNotes,
}: DetailPageProps & { priceList: PriceListDetail }) {
  const saveBarId = useElementId("price-list-save-bar");
  const deleteModalId = useElementId("delete-price-list-modal");
  const form = useSaveBarForm({
    saveBarId,
    savedValues: priceList.fields,
    validate: validatePriceListFields,
    onSave: async (fields) => {
      await onSave(fields);
      shopify.toast.show("Price list saved");
    },
  });
  const fieldProps = {
    values: form.values,
    errors: form.errors,
    onChange: form.setValue,
    onBlur: form.markTouched,
    registerField: form.registerField,
  };

  return (
    <PageShell heading={priceList.fields.name} backHref={backHref}>
      <SaveBar id={saveBarId} isSaving={form.isSaving} onSave={form.save} onDiscard={form.discard} />
      <s-button slot="secondary-actions" onClick={onDuplicate}>
        Duplicate
      </s-button>
      <s-button slot="secondary-actions" tone="critical" commandFor={deleteModalId} command="--show">
        Delete
      </s-button>
      {form.hasSaveFailed && <SaveErrorBanner onRetry={form.save} />}
      <DetailsSection {...fieldProps} />
      <CustomersSection
        customers={priceList.customers}
        onAddCustomers={() => onAddCustomers?.()}
        onRemoveCustomer={(customerId) => onRemoveCustomer?.(customerId)}
      />
      <PricingSection {...fieldProps} />
      <SummarySection priceList={priceList} />
      <NotesSection notes={priceList.notes} onEditNotes={() => onEditNotes?.()} />
      {learnMoreHref && <FooterHelp learnMoreHref={learnMoreHref} />}
      <DeleteModal id={deleteModalId} onDelete={() => onDelete?.()} />
    </PageShell>
  );
}

export function DetailPage(props: DetailPageProps) {
  const { priceList, isLoading = false, backHref, onRetryLoad } = props;

  if (isLoading) {
    return (
      <PageShell heading="Price list" backHref={backHref}>
        <LoadingSection />
      </PageShell>
    );
  }
  if (!priceList) {
    return (
      <PageShell heading="Price list" backHref={backHref}>
        <LoadErrorBanner onRetry={() => onRetryLoad?.()} />
      </PageShell>
    );
  }
  return <PriceListEditor key={priceList.id} {...props} priceList={priceList} />;
}
