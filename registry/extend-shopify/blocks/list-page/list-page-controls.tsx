import { useRef } from "react";

import { useElementId, useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { type BulkAction, type ListFilter, type ListPageConfig, type Resource, type SortOption } from "./list-page-types";
import { describeFilterChip, getFilterValues, type FilterOption, type ListQuery } from "./list-page-query";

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

export function SearchBox({
  resource,
  value,
  onChange,
}: {
  resource: Resource;
  value: string;
  onChange: (value: string) => void;
}) {
  const fieldRef = useRef<HTMLElementTagNameMap["s-search-field"]>(null);
  useWcEvent(fieldRef, "input", () => onChange(fieldRef.current?.value ?? ""));
  useWcProperty(fieldRef, "s-search-field", "value", value);

  return (
    <s-search-field
      ref={fieldRef}
      label={`Search ${resource.plural}`}
      labelAccessibilityVisibility="exclusive"
      placeholder={`Search ${resource.plural}`}
    />
  );
}

// A button that opens a popover with a multi-select choice list, the way the admin's filter pills work.
export function ChoiceFilter({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: FilterOption[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const id = useElementId("filter");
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

export function SortMenu({
  sorts,
  sortId,
  onChange,
}: {
  sorts: SortOption[];
  sortId: string;
  onChange: (sortId: string) => void;
}) {
  const menuId = useElementId("sort-menu");
  const listRef = useRef<HTMLElementTagNameMap["s-choice-list"]>(null);
  useWcEvent(listRef, "change", () => {
    const [chosen] = listRef.current?.values ?? [];
    if (chosen && sorts.some((option) => option.id === chosen)) onChange(chosen);
  });
  useWcProperty(listRef, "s-choice-list", "values", sortId === "" ? [] : [sortId]);

  return (
    <>
      <s-button icon="sort" variant="secondary" accessibilityLabel="Sort" commandFor={menuId} />
      <s-popover id={menuId}>
        <s-box padding="small">
          <s-choice-list ref={listRef} label="Sort by" name={`${menuId}-by`}>
            {sorts.map((option) => (
              <s-choice key={option.id} value={option.id}>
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

export function FilterChips({
  filters,
  query,
  onChange,
  onClearAll,
}: {
  filters: ListFilter[];
  query: ListQuery;
  onChange: (filterKey: string, values: string[]) => void;
  onClearAll: () => void;
}) {
  const activeFilters = filters.filter((filter) => getFilterValues(query, filter.key).length > 0);
  if (activeFilters.length === 0) return null;
  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      {activeFilters.map((filter) => (
        <RemovableChip
          key={filter.key}
          label={describeFilterChip(filter, getFilterValues(query, filter.key))}
          removeLabel={`Remove ${filter.label.toLowerCase()} filter`}
          onRemove={() => onChange(filter.key, [])}
        />
      ))}
      <s-button variant="tertiary" onClick={onClearAll}>
        Clear all
      </s-button>
    </s-stack>
  );
}

function BulkButton({
  action,
  modalId,
  onAction,
}: {
  action: BulkAction;
  modalId: string;
  onAction: (actionId: string) => void;
}) {
  if (action.isDestructive) {
    return (
      <s-button variant="secondary" tone="critical" commandFor={modalId}>
        {action.label}
      </s-button>
    );
  }
  return (
    <s-button variant="secondary" onClick={() => onAction(action.id)}>
      {action.label}
    </s-button>
  );
}

// A destructive action asks first, and names what it will touch: "Delete 2 price lists".
function ConfirmModal({
  action,
  modalId,
  resource,
  selectedCount,
  onConfirm,
}: {
  action: BulkAction;
  modalId: string;
  resource: Resource;
  selectedCount: number;
  onConfirm: () => void;
}) {
  const heading = `${action.label} ${selectedCount} ${selectedCount === 1 ? resource.singular : resource.plural}`;
  return (
    <s-modal id={modalId} heading={heading}>
      <s-text>This can’t be undone</s-text>
      <s-button slot="secondary-actions" commandFor={modalId} command="--hide">
        Cancel
      </s-button>
      <s-button slot="primary-action" variant="primary" tone="critical" commandFor={modalId} command="--hide" onClick={onConfirm}>
        {heading}
      </s-button>
    </s-modal>
  );
}

// Shown in the table's filters slot while rows are selected, in place of the search and filters.
export function BulkBar({
  config,
  actions,
  selectedCount,
  pageSize,
  onAction,
}: {
  config: ListPageConfig;
  actions: BulkAction[];
  selectedCount: number;
  pageSize: number;
  onAction: (actionId: string) => void;
}) {
  const { resource } = config;
  const modalIdPrefix = useElementId("bulk-modal");
  return (
    <s-stack slot="filters" direction="inline" gap="base" alignItems="center" justifyContent="space-between">
      <s-text type="strong">
        {selectedCount} of {pageSize} selected
      </s-text>
      <s-stack direction="inline" gap="small-200">
        {actions.map((action) => (
          <BulkButton key={action.id} action={action} modalId={`${modalIdPrefix}-${action.id}`} onAction={onAction} />
        ))}
      </s-stack>
      {actions
        .filter((action) => action.isDestructive)
        .map((action) => (
          <ConfirmModal
            key={action.id}
            action={action}
            modalId={`${modalIdPrefix}-${action.id}`}
            resource={resource}
            selectedCount={selectedCount}
            onConfirm={() => onAction(action.id)}
          />
        ))}
    </s-stack>
  );
}
