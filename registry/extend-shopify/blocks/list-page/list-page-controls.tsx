import { useRef } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { STATUS_LABELS, type PriceListStatus } from "./price-list";
import { SORT_OPTIONS, isSortKey, type PriceListQuery, type SortKey } from "./price-list-query";

type ChoiceOption = { value: string; label: string };

export function Checkbox({
  id,
  label,
  checked,
  isIndeterminate = false,
  onToggle,
}: {
  id?: string;
  label: string;
  checked: boolean;
  isIndeterminate?: boolean;
  onToggle: () => void;
}) {
  const ref = useRef<HTMLElementTagNameMap["s-checkbox"]>(null);
  useWcEvent(ref, "change", onToggle);
  useWcProperty(ref, "s-checkbox", "checked", checked);
  useWcProperty(ref, "s-checkbox", "indeterminate", isIndeterminate);
  return <s-checkbox ref={ref} id={id} accessibilityLabel={label} />;
}

export function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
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

// A button that opens a popover with a multi-select choice list, the way the admin's filter pills work.
export function ChoiceFilter({
  id,
  label,
  options,
  values,
  onChange,
}: {
  id: string;
  label: string;
  options: ChoiceOption[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const listRef = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(listRef, "change", () => onChange(listRef.current?.values ?? []));
  useWcProperty(listRef, "s-choice-list", "values", values);

  return (
    <>
      <s-button variant="secondary" commandFor={id}>
        {label}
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

export function SortMenu({ sort, onChange }: { sort: SortKey; onChange: (sort: SortKey) => void }) {
  const listRef = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(listRef, "change", () => {
    const [chosen] = listRef.current?.values ?? [];
    if (chosen && isSortKey(chosen)) onChange(chosen);
  });
  useWcProperty(listRef, "s-choice-list", "values", [sort]);

  return (
    <>
      <s-button icon="sort" variant="secondary" accessibilityLabel="Sort" commandFor="sort-menu" />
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

function RemovableChip({
  label,
  removeLabel,
  onRemove,
}: {
  label: string;
  removeLabel: string;
  onRemove: () => void;
}) {
  const ref = useRef<HTMLElementTagNameMap["s-clickable-chip"]>(null);
  useWcEvent(ref, "remove", onRemove);
  return (
    <s-clickable-chip ref={ref} removable accessibilityLabel={removeLabel}>
      {label}
    </s-clickable-chip>
  );
}

function describeStatuses(statuses: PriceListStatus[]): string {
  return statuses.map((status) => STATUS_LABELS[status].toLowerCase()).join(", ");
}

export function FilterChips({
  query,
  onChange,
  onClearAll,
}: {
  query: PriceListQuery;
  onChange: (change: Partial<Pick<PriceListQuery, "statuses" | "currencies">>) => void;
  onClearAll: () => void;
}) {
  if (query.statuses.length === 0 && query.currencies.length === 0) return null;
  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      {query.statuses.length > 0 && (
        <RemovableChip
          label={`Status: ${describeStatuses(query.statuses)}`}
          removeLabel="Remove status filter"
          onRemove={() => onChange({ statuses: [] })}
        />
      )}
      {query.currencies.length > 0 && (
        <RemovableChip
          label={`Currency: ${query.currencies.join(", ")}`}
          removeLabel="Remove currency filter"
          onRemove={() => onChange({ currencies: [] })}
        />
      )}
      <s-button variant="tertiary" onClick={onClearAll}>
        Clear all
      </s-button>
    </s-stack>
  );
}

// Shown in the table's filters slot while rows are selected, in place of the search and filters.
export function BulkBar({
  selectedCount,
  pageSize,
  onActivate,
  onSetAsDraft,
  onDelete,
}: {
  selectedCount: number;
  pageSize: number;
  onActivate: () => void;
  onSetAsDraft: () => void;
  onDelete: () => void;
}) {
  const deleteHeading = `Delete ${selectedCount} ${selectedCount === 1 ? "price list" : "price lists"}`;
  return (
    <s-stack slot="filters" direction="inline" gap="base" alignItems="center" justifyContent="space-between">
      <s-text type="strong">
        {selectedCount} of {pageSize} selected
      </s-text>
      <s-stack direction="inline" gap="small-200">
        <s-button variant="secondary" onClick={onActivate}>
          Activate
        </s-button>
        <s-button variant="secondary" onClick={onSetAsDraft}>
          Set as draft
        </s-button>
        <s-button variant="secondary" tone="critical" commandFor="delete-price-lists-modal">
          Delete
        </s-button>
      </s-stack>
      <s-modal id="delete-price-lists-modal" heading={deleteHeading}>
        <s-text>This can’t be undone.</s-text>
        <s-button slot="secondary-actions" commandFor="delete-price-lists-modal" command="--hide">
          Cancel
        </s-button>
        <s-button
          slot="primary-action"
          variant="primary"
          tone="critical"
          commandFor="delete-price-lists-modal"
          command="--hide"
          onClick={onDelete}
        >
          {deleteHeading}
        </s-button>
      </s-modal>
    </s-stack>
  );
}
