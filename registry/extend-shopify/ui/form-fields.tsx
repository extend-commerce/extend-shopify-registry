import { useEffect, useRef, type ComponentProps, type RefObject } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

// Controlled wrappers for Shopify's form fields. React renders before Shopify's script defines the
// elements, so each wrapper sets value, checked and values as DOM properties (use-wc) and reads
// Shopify's own change events. Pass `error` only after the merchant has left the field.

type FieldError = { error?: string };

type FieldRef = {
  /** Pass `form.registerField(name)` from `useSaveBarForm`, so a failed save can focus this field. */
  fieldRef?: (element: HTMLElement | null) => void;
};

type FieldBehaviour = FieldError & FieldRef & {
  /** Called when focus leaves the field. Use it to start showing that field's error. */
  onFieldBlur?: () => void;
};

type ChoiceOption = { value: string; label: string };

function useFieldRef(ref: RefObject<HTMLElement | null>, fieldRef: FieldRef["fieldRef"]): void {
  useEffect(() => {
    fieldRef?.(ref.current);
    return () => fieldRef?.(null);
  }, [ref, fieldRef]);
}

function useTextBinding(
  ref: RefObject<(HTMLElement & { value: string }) | null>,
  tagName: string,
  value: string,
  onValueChange: (value: string) => void,
  onFieldBlur: (() => void) | undefined,
): void {
  useWcEvent(ref, "input", () => onValueChange(ref.current?.value ?? ""));
  useWcEvent(ref, "blur", () => onFieldBlur?.());
  useWcProperty(ref, tagName, "value", value);
}

type TextFieldProps = Omit<ComponentProps<"s-text-field">, "ref" | "value" | "error"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void };

export function TextField({ value, onValueChange, onFieldBlur, fieldRef, ...fieldProps }: TextFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-text-field"]>(null);
  useTextBinding(ref, "s-text-field", value, onValueChange, onFieldBlur);
  useFieldRef(ref, fieldRef);
  return <s-text-field ref={ref} {...fieldProps} />;
}

type TextAreaFieldProps = Omit<ComponentProps<"s-text-area">, "ref" | "value" | "error"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void };

export function TextAreaField({ value, onValueChange, onFieldBlur, fieldRef, ...fieldProps }: TextAreaFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-text-area"]>(null);
  useTextBinding(ref, "s-text-area", value, onValueChange, onFieldBlur);
  useFieldRef(ref, fieldRef);
  return <s-text-area ref={ref} {...fieldProps} />;
}

type UrlFieldProps = Omit<ComponentProps<"s-url-field">, "ref" | "value" | "error"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void };

export function UrlField({ value, onValueChange, onFieldBlur, fieldRef, ...fieldProps }: UrlFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-url-field"]>(null);
  useTextBinding(ref, "s-url-field", value, onValueChange, onFieldBlur);
  useFieldRef(ref, fieldRef);
  return <s-url-field ref={ref} {...fieldProps} />;
}

type NumberFieldProps = Omit<ComponentProps<"s-number-field">, "ref" | "value" | "error"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void };

export function NumberField({ value, onValueChange, onFieldBlur, fieldRef, ...fieldProps }: NumberFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-number-field"]>(null);
  useTextBinding(ref, "s-number-field", value, onValueChange, onFieldBlur);
  useFieldRef(ref, fieldRef);
  return <s-number-field ref={ref} {...fieldProps} />;
}

type MoneyFieldProps = Omit<ComponentProps<"s-money-field">, "ref" | "value" | "error"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void };

export function MoneyField({ value, onValueChange, onFieldBlur, fieldRef, ...fieldProps }: MoneyFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-money-field"]>(null);
  useTextBinding(ref, "s-money-field", value, onValueChange, onFieldBlur);
  useFieldRef(ref, fieldRef);
  return <s-money-field ref={ref} {...fieldProps} />;
}

type SelectFieldProps = Omit<ComponentProps<"s-select">, "ref" | "value" | "error" | "children"> &
  FieldBehaviour & { value: string; onValueChange: (value: string) => void; options: ChoiceOption[] };

export function SelectField({ value, onValueChange, onFieldBlur, fieldRef, options, ...fieldProps }: SelectFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-select"]>(null);
  useWcEvent(ref, "change", () => onValueChange(ref.current?.value ?? ""));
  useWcEvent(ref, "blur", () => onFieldBlur?.());
  useWcProperty(ref, "s-select", "value", value);
  useFieldRef(ref, fieldRef);
  return (
    <s-select ref={ref} {...fieldProps}>
      {options.map((option) => (
        <s-option key={option.value} value={option.value}>
          {option.label}
        </s-option>
      ))}
    </s-select>
  );
}

type SwitchFieldProps = Omit<ComponentProps<"s-switch">, "ref" | "checked" | "error"> &
  FieldBehaviour & { checked: boolean; onCheckedChange: (checked: boolean) => void };

export function SwitchField({ checked, onCheckedChange, onFieldBlur, fieldRef, ...fieldProps }: SwitchFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-switch"]>(null);
  useWcEvent(ref, "change", () => onCheckedChange(ref.current?.checked ?? false));
  useWcEvent(ref, "blur", () => onFieldBlur?.());
  useWcProperty(ref, "s-switch", "checked", checked);
  useFieldRef(ref, fieldRef);
  return <s-switch ref={ref} {...fieldProps} />;
}

type ChoiceListFieldProps = Omit<ComponentProps<"s-choice-list">, "ref" | "values" | "error" | "children"> &
  FieldError & FieldRef & { values: string[]; onValuesChange: (values: string[]) => void; options: ChoiceOption[] };

export function ChoiceListField({ values, onValuesChange, fieldRef, options, ...fieldProps }: ChoiceListFieldProps) {
  const ref = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(ref, "change", () => onValuesChange(ref.current?.values ?? []));
  useWcProperty(ref, "s-choice-list", "values", values);
  useFieldRef(ref, fieldRef);
  return (
    <s-choice-list ref={ref} {...fieldProps}>
      {options.map((option) => (
        <s-choice key={option.value} value={option.value}>
          {option.label}
        </s-choice>
      ))}
    </s-choice-list>
  );
}
