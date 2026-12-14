import { type FieldErrors, type FieldRegistrar } from "@/registry/extend-shopify/hooks/use-save-bar-form";
import { NumberField, SelectField, TextAreaField, TextField, UrlField } from "@/registry/extend-shopify/ui/form-fields";

import {
  ADJUSTMENT_OPTIONS,
  isPriceAdjustment,
  type CreatePriceListFields,
} from "./create-price-list";

type FieldSectionProps = {
  values: CreatePriceListFields;
  errors: FieldErrors<CreatePriceListFields>;
  onChange: <TName extends keyof CreatePriceListFields>(name: TName, value: CreatePriceListFields[TName]) => void;
  onBlur: (name: keyof CreatePriceListFields) => void;
  registerField: (name: keyof CreatePriceListFields) => FieldRegistrar;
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
      <UrlField
        label="Catalog page"
        name="catalog-page"
        required
        details="Customers open this page to see these prices"
        value={values.catalogUrl}
        error={errors.catalogUrl}
        onValueChange={(catalogUrl) => onChange("catalogUrl", catalogUrl)}
        onFieldBlur={() => onBlur("catalogUrl")}
        fieldRef={registerField("catalogUrl")}
      />
    </s-section>
  );
}

export function PricingSection({ values, errors, onChange, onBlur, registerField }: FieldSectionProps) {
  return (
    <s-section heading="Pricing" subheading="Choose how this price list changes your standard prices">
      <SelectField
        label="Adjustment"
        name="adjustment"
        options={[...ADJUSTMENT_OPTIONS]}
        value={values.adjustment}
        onValueChange={(adjustment) => {
          if (isPriceAdjustment(adjustment)) onChange("adjustment", adjustment);
        }}
      />
      {values.adjustment === "percent" && (
        <NumberField
          label="Percent off standard prices"
          name="percent-off"
          required
          suffix="%"
          min={0}
          max={100}
          value={values.percentOff}
          error={errors.percentOff}
          onValueChange={(percentOff) => onChange("percentOff", percentOff)}
          onFieldBlur={() => onBlur("percentOff")}
          fieldRef={registerField("percentOff")}
        />
      )}
    </s-section>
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
