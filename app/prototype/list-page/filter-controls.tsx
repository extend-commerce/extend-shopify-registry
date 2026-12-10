import { useRef } from "react";

import { SORT_OPTIONS, type SortKey } from "./price-list-query";
import { useWcEvent, useWcProperty } from "./use-wc";

type ChoiceOption = { value: string; label: string };

type ChoiceFilterProps = {
  id: string;
  label: string;
  options: ChoiceOption[];
  values: string[];
  buttonLabel?: string;
  onChange: (values: string[]) => void;
};

// A button that opens a popover with a multi-select choice list, the way the admin's filter pills work.
export function ChoiceFilter({ id, label, buttonLabel = label, options, values, onChange }: ChoiceFilterProps) {
  const listRef = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(listRef, "change", () => {
    onChange(listRef.current?.values ?? []);
  });
  useWcProperty(listRef, "s-choice-list", "values", values);

  return (
    <>
      <s-button variant="secondary" commandFor={id}>
        {buttonLabel}
      </s-button>
      <s-popover id={id}>
        <s-box padding="small">
          <s-choice-list ref={listRef} label={label} name={id} multiple>
            {options.map((option) => (
              <s-choice key={option.value} value={option.value}>
                {option.label}
              </s-choice>
            ))}
          </s-choice-list>
        </s-box>
      </s-popover>
    </>
  );
}

type SortMenuProps = {
  sort: SortKey;
  onChange: (sort: SortKey) => void;
};

export function SortMenu({ sort, onChange }: SortMenuProps) {
  const listRef = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(listRef, "change", () => {
    const next = SORT_OPTIONS.find((option) => option.key === listRef.current?.values?.[0]);
    if (next) onChange(next.key);
  });
  useWcProperty(listRef, "s-choice-list", "values", [sort]);

  return (
    <>
      <s-button
        icon="sort"
        variant="secondary"
        accessibilityLabel="Sort"
        commandFor="sort-menu"
      />
      <s-popover id="sort-menu">
        <s-box padding="small">
          <s-choice-list ref={listRef} label="Sort by" name="sort-by">
            {SORT_OPTIONS.map((option) => (
              <s-choice key={option.key} value={option.key}>
                {option.label}
              </s-choice>
            ))}
          </s-choice-list>
        </s-box>
      </s-popover>
    </>
  );
}

type SearchBoxProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SearchBox({ value, onChange }: SearchBoxProps) {
  const fieldRef = useRef<HTMLElementTagNameMap["s-search-field"]>(null);
  useWcEvent(fieldRef, "input", () => onChange(fieldRef.current?.value ?? ""));
  useWcProperty(fieldRef, "s-search-field", "value", value);

  return (
    <s-search-field
      ref={fieldRef}
      label="Search price lists"
      labelAccessibilityVisibility="exclusive"
      placeholder="Search price lists"
    />
  );
}

type SelectFilterProps = {
  label: string;
  anyLabel: string;
  options: ChoiceOption[];
  value: string;
  onChange: (value: string) => void;
};

// A single-choice filter: the "Any ..." option clears it.
export function SelectFilter({ label, anyLabel, options, value, onChange }: SelectFilterProps) {
  const selectRef = useRef<HTMLElementTagNameMap["s-select"]>(null);
  useWcEvent(selectRef, "change", () => onChange(selectRef.current?.value ?? ""));
  useWcProperty(selectRef, "s-select", "value", value);

  return (
    <s-select ref={selectRef} label={label} labelAccessibilityVisibility="exclusive">
      <s-option value="">{anyLabel}</s-option>
      {options.map((option) => (
        <s-option key={option.value} value={option.value}>
          {option.label}
        </s-option>
      ))}
    </s-select>
  );
}
