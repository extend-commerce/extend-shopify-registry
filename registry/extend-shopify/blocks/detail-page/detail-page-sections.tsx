import { type FieldErrors, type FieldRegistrar } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import {
  MoneyField,
  NumberField,
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
} from "@/registry/extend-shopify/ui/form-fields";

import {
  CURRENCY_OPTIONS,
  STATUS_LABELS,
  STATUS_TONES,
  describeAdjustment,
  formatCustomerCount,
  formatDate,
  isCurrencyCode,
  type PriceListDetail,
  type PriceListFields,
} from "./price-list-detail";

type FieldSectionProps = {
  values: PriceListFields;
  errors: FieldErrors<PriceListFields>;
  onChange: <TName extends keyof PriceListFields>(name: TName, value: PriceListFields[TName]) => void;
  onBlur: (name: keyof PriceListFields) => void;
  registerField: (name: keyof PriceListFields) => FieldRegistrar;
};

export function DetailsSection({ values, errors, onChange, onBlur, registerField }: FieldSectionProps) {
  return (
    <s-section heading="Price list details">
      <TextField
        label="Name"
        name="name"
        required
        details="Only your team sees this name"
        value={values.name}
        error={errors.name}
        onValueChange={(name) => onChange("name", name)}
        onFieldBlur={() => onBlur("name")}
        fieldRef={registerField("name")}
      />
      <TextAreaField
        label="Description"
        name="description"
        details="Tell your team who this price list is for"
        value={values.description}
        onValueChange={(description) => onChange("description", description)}
      />
    </s-section>
  );
}

export function PricingSection({ values, errors, onChange, onBlur, registerField }: FieldSectionProps) {
  return (
    <s-section heading="Pricing" subheading="Choose how this price list changes your standard prices">
      <SelectField
        label="Currency"
        name="currency"
        options={[...CURRENCY_OPTIONS]}
        value={values.currency}
        onValueChange={(currency) => {
          if (isCurrencyCode(currency)) onChange("currency", currency);
        }}
      />
      <NumberField
        label="Percent off standard prices"
        name="percent-off"
        suffix="%"
        min={0}
        max={100}
        value={values.percentOff}
        error={errors.percentOff}
        onValueChange={(percentOff) => onChange("percentOff", percentOff)}
        onFieldBlur={() => onBlur("percentOff")}
        fieldRef={registerField("percentOff")}
      />
      <MoneyField
        label="Minimum order amount"
        name="minimum-order"
        currencyCode={values.currency}
        details="Leave empty for no minimum"
        value={values.minimumOrder}
        error={errors.minimumOrder}
        onValueChange={(minimumOrder) => onChange("minimumOrder", minimumOrder)}
        onFieldBlur={() => onBlur("minimumOrder")}
        fieldRef={registerField("minimumOrder")}
      />
      <SwitchField
        label="Hide compare-at prices"
        name="hide-compare-at-prices"
        details="Customers on this price list see only their own price"
        checked={values.isCompareAtPriceHidden}
        onCheckedChange={(isCompareAtPriceHidden) => onChange("isCompareAtPriceHidden", isCompareAtPriceHidden)}
      />
    </s-section>
  );
}

// Sections in the aside slot render as a sidebar. The status goes in the supplemental slot.
// It shows the saved price list, not the values being edited.
export function SummarySection({ priceList }: { priceList: PriceListDetail }) {
  return (
    <s-section slot="aside" heading="Summary">
      <s-badge slot="supplemental" tone={STATUS_TONES[priceList.status]}>
        {STATUS_LABELS[priceList.status]}
      </s-badge>
      <s-unordered-list>
        <s-list-item>{formatCustomerCount(priceList.customers.length)}</s-list-item>
        <s-list-item>{describeAdjustment(priceList.fields.percentOff)}</s-list-item>
        <s-list-item>Updated {formatDate(priceList.updatedAt)}</s-list-item>
      </s-unordered-list>
    </s-section>
  );
}

// An icon-only action needs an accessibilityLabel so that screen readers can name it.
export function NotesSection({ notes, onEditNotes }: { notes: string; onEditNotes: () => void }) {
  return (
    <s-section slot="aside" heading="Notes">
      <s-button slot="secondary-actions" variant="tertiary" icon="edit" accessibilityLabel="Edit notes" onClick={onEditNotes} />
      <s-paragraph color="subdued">{notes === "" ? "No notes" : notes}</s-paragraph>
    </s-section>
  );
}

export function DeleteModal({ id, onDelete }: { id: string; onDelete: () => void }) {
  return (
    <s-modal id={id} heading="Delete price list">
      <s-text>Customers on this price list go back to your standard prices. This can’t be undone.</s-text>
      <s-button slot="secondary-actions" commandFor={id} command="--hide">
        Cancel
      </s-button>
      <s-button
        slot="primary-action"
        variant="primary"
        tone="critical"
        commandFor={id}
        command="--hide"
        onClick={onDelete}
      >
        Delete price list
      </s-button>
    </s-modal>
  );
}

export function FooterHelp({ learnMoreHref }: { learnMoreHref: string }) {
  return (
    <s-stack alignItems="center" paddingBlock="large">
      <s-text color="subdued">
        Learn more about{" "}
        <s-link href={learnMoreHref} target="_blank">
          price lists
        </s-link>
      </s-text>
    </s-stack>
  );
}
