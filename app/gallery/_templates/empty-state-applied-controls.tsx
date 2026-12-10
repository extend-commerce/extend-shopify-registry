"use client";

import { useRef } from "react";

import { useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

// Stands in for the search field and filter chips of the merchant's own table, which the empty state sits under.
export function AppliedControls({ searchTerm, filterLabels }: { searchTerm: string; filterLabels: string[] }) {
  const searchRef = useRef<HTMLElementTagNameMap["s-search-field"]>(null);
  useWcProperty(searchRef, "s-search-field", "value", searchTerm);

  return (
    <s-stack direction="block" gap="small-200">
      <s-search-field
        ref={searchRef}
        label="Search price lists"
        labelAccessibilityVisibility="exclusive"
        placeholder="Search price lists"
      />
      {filterLabels.length > 0 && (
        <s-stack direction="inline" gap="small-200">
          {filterLabels.map((label) => (
            <s-chip key={label}>{label}</s-chip>
          ))}
        </s-stack>
      )}
    </s-stack>
  );
}
