"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { PrototypeSwitcher } from "@/components/prototype-switcher";

import { usePriceListQuery } from "./price-list-query";
import {
  LIST_STATES,
  getRowsForState,
  type ListState,
} from "./sample-data";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";

const VARIANTS = [
  { key: "A", label: "Resource index" },
  { key: "B", label: "Saved views" },
  { key: "C", label: "Summary first" },
];

function parseState(value: string | null): ListState {
  return LIST_STATES.find((state) => state.key === value)?.key ?? "data";
}

function parseVariant(value: string | null): string {
  return VARIANTS.find((variant) => variant.key === value)?.key ?? "A";
}

export function ListPage() {
  const searchParams = useSearchParams();
  const state = parseState(searchParams.get("state"));
  const variant = parseVariant(searchParams.get("variant"));

  return (
    <>
      {/* Keyed on the state so filters and selection reset when the state changes. */}
      <ListPageBody key={state} state={state} variant={variant} />
      <PrototypeSwitcher
        variants={VARIANTS}
        currentVariant={variant}
        states={LIST_STATES}
        currentState={state}
      />
    </>
  );
}

function ListPageBody({ state, variant }: { state: ListState; variant: string }) {
  const rows = useMemo(() => getRowsForState(state), [state]);
  // All rows before filtering, so the empty state can tell "nothing yet" from "nothing matched".
  const list = usePriceListQuery(state, rows);
  const props = { state, rows, list };

  return (
    <div className="pb-24">
      {variant === "A" && <VariantA {...props} />}
      {variant === "B" && <VariantB {...props} />}
      {variant === "C" && <VariantC {...props} />}
    </div>
  );
}
