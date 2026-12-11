import { useRef, useState } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { clampPage, filterCustomers, getPageCount, getPageRows } from "./customer-query";
import { formatCount, formatEmail, getInitials, type PriceListCustomer } from "./price-list-detail";

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLElementTagNameMap["s-search-field"]>(null);
  useWcEvent(ref, "input", () => onChange(ref.current?.value ?? ""));
  useWcProperty(ref, "s-search-field", "value", value);
  return (
    <s-search-field
      ref={ref}
      slot="filters"
      label="Search customers"
      labelAccessibilityVisibility="exclusive"
      placeholder="Search customers"
    />
  );
}

function CustomerRow({ customer, onRemove }: { customer: PriceListCustomer; onRemove: () => void }) {
  return (
    <s-table-row>
      <s-table-cell>
        <s-stack direction="inline" gap="base" alignItems="center">
          <s-avatar size="small" initials={getInitials(customer.name)} />
          <s-link href="#">{customer.name}</s-link>
        </s-stack>
      </s-table-cell>
      <s-table-cell>{formatEmail(customer.email)}</s-table-cell>
      <s-table-cell>
        <s-stack direction="inline" gap="base" alignItems="center" justifyContent="end">
          <s-button
            icon="x"
            tone="neutral"
            variant="tertiary"
            accessibilityLabel={`Remove ${customer.name} from this price list`}
            onClick={onRemove}
          />
        </s-stack>
      </s-table-cell>
    </s-table-row>
  );
}

function NoCustomers({ onAddCustomers }: { onAddCustomers: () => void }) {
  return (
    <s-empty-state heading="No customers on this price list">
      <s-text slot="subheading">Add customers to give them these prices</s-text>
      <s-button slot="primary-action" variant="primary" onClick={onAddCustomers}>
        Add customers
      </s-button>
    </s-empty-state>
  );
}

function NoMatchingCustomers({ onClearSearch }: { onClearSearch: () => void }) {
  return (
    <s-empty-state heading="No customers match that search">
      <s-icon slot="graphic" type="search" />
      <s-text slot="subheading">Try a different search term</s-text>
      <s-button slot="secondary-actions" variant="secondary" onClick={onClearSearch}>
        Clear search
      </s-button>
    </s-empty-state>
  );
}

// The header holds the count and the action, and padding="none" lets the table reach the section edges.
// The count comes from the same list as the rows, so it stays right when customers are added or removed.
export function CustomersSection({
  customers,
  onAddCustomers,
  onRemoveCustomer,
}: {
  customers: PriceListCustomer[];
  onAddCustomers: () => void;
  onRemoveCustomer: (customerId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const tableRef = useRef<HTMLElementTagNameMap["s-table"]>(null);
  const matchingCustomers = filterCustomers(customers, search);
  const page = clampPage(requestedPage, matchingCustomers.length);
  const pageCount = getPageCount(matchingCustomers.length);
  useWcEvent(tableRef, "nextpage", () => setRequestedPage(page + 1));
  useWcEvent(tableRef, "previouspage", () => setRequestedPage(page - 1));

  if (customers.length === 0) {
    return (
      <s-section heading="Customers">
        <NoCustomers onAddCustomers={onAddCustomers} />
      </s-section>
    );
  }

  return (
    <s-section heading="Customers" padding="none">
      <s-badge slot="accessory">{formatCount(customers.length)}</s-badge>
      <s-button slot="secondary-actions" onClick={onAddCustomers}>
        Add customers
      </s-button>
      <s-table
        ref={tableRef}
        paginate={pageCount > 1}
        hasPreviousPage={page > 1}
        hasNextPage={page < pageCount}
      >
        <SearchField
          value={search}
          onChange={(value) => {
            setSearch(value);
            setRequestedPage(1);
          }}
        />
        <s-table-header-row>
          <s-table-header listSlot="primary">Customer</s-table-header>
          <s-table-header listSlot="secondary">Email</s-table-header>
          <s-table-header listSlot="inline">
            <s-stack alignItems="end">Actions</s-stack>
          </s-table-header>
        </s-table-header-row>
        <s-table-body>
          {matchingCustomers.length === 0 && <NoMatchingCustomers onClearSearch={() => setSearch("")} />}
          {getPageRows(matchingCustomers, page).map((customer) => (
            <CustomerRow key={customer.id} customer={customer} onRemove={() => onRemoveCustomer(customer.id)} />
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}
