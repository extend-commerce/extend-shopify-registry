"use client";

import { useEffect, useRef, useState } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { isIsoDate } from "../list-page/format-cell-value";

import { isPresetDays, RANGE_OPTIONS, type ReportRange } from "./report-range";

export const END_BEFORE_START_ERROR = "End date can’t be before the start date";

type CustomDates = { start: string; end: string };

/** A missing or half-typed date is not an error yet. The merchant is still choosing. */
export function checkCustomDates(start: string, end: string): "waiting" | "end-before-start" | "valid" {
  if (!isIsoDate(start) || !isIsoDate(end)) return "waiting";
  return start > end ? "end-before-start" : "valid";
}

export function RangeField({
  range,
  isUpdating,
  onRangeChange,
}: {
  range: ReportRange;
  isUpdating: boolean;
  onRangeChange: (range: ReportRange) => void;
}) {
  const selectRef = useRef<HTMLElementTagNameMap["s-select"]>(null);
  const startRef = useRef<HTMLElementTagNameMap["s-date-field"]>(null);
  const endRef = useRef<HTMLElementTagNameMap["s-date-field"]>(null);
  const onRangeChangeRef = useRef(onRangeChange);
  const [isCustomOpen, setIsCustomOpen] = useState(range.preset === "custom");
  const [customError, setCustomError] = useState<string | null>(null);
  const showCustom = isCustomOpen || range.preset === "custom";
  const selectValue = showCustom ? "custom" : range.preset;
  const appliedDates: CustomDates | null = range.preset === "custom" ? { start: range.start, end: range.end } : null;
  const appliedStart = appliedDates?.start ?? "";
  const appliedEnd = appliedDates?.end ?? "";

  useEffect(() => {
    onRangeChangeRef.current = onRangeChange;
  });

  useEffect(() => {
    if (range.preset !== "custom") setIsCustomOpen(false);
  }, [range.preset]);

  useWcEvent(selectRef, "change", () => {
    const chosen = selectRef.current?.value ?? "";
    if (isPresetDays(chosen)) {
      setIsCustomOpen(false);
      setCustomError(null);
      onRangeChange({ preset: chosen });
      return;
    }
    if (chosen === "custom") setIsCustomOpen(true);
  });
  useWcProperty(selectRef, "s-select", "value", selectValue);

  // The fields mount only after Custom is chosen, so the values and the listeners are set up then.
  // useWcEvent would miss them: it binds once, while the ref is still empty.
  // The values follow the applied range only. A parent that renders again must not wipe a date the merchant is still choosing.
  useEffect(() => {
    if (!showCustom) return;
    let isCancelled = false;
    void customElements.whenDefined("s-date-field").then(() => {
      if (isCancelled || !startRef.current || !endRef.current) return;
      startRef.current.value = appliedStart;
      endRef.current.value = appliedEnd;
    });
    return () => {
      isCancelled = true;
    };
  }, [showCustom, appliedStart, appliedEnd]);

  useEffect(() => {
    if (!showCustom) return;
    const start = startRef.current;
    const end = endRef.current;
    if (!start || !end) return;
    const onChange = () => {
      const startValue = startRef.current?.value ?? "";
      const endValue = endRef.current?.value ?? "";
      const check = checkCustomDates(startValue, endValue);
      setCustomError(check === "end-before-start" ? END_BEFORE_START_ERROR : null);
      if (check !== "valid") return;
      onRangeChangeRef.current({ preset: "custom", start: startValue, end: endValue });
    };
    start.addEventListener("change", onChange);
    end.addEventListener("change", onChange);
    return () => {
      start.removeEventListener("change", onChange);
      end.removeEventListener("change", onChange);
    };
  }, [showCustom]);

  return (
    <s-stack gap="base">
      <s-select ref={selectRef} label="Range">
        {RANGE_OPTIONS.map((option) => (
          <s-option key={option.value} value={option.value}>
            {option.label}
          </s-option>
        ))}
      </s-select>
      <s-text>{isUpdating ? "Updating the report" : "Compared with the previous period"}</s-text>
      {showCustom && (
        <s-grid gap="base" gridTemplateColumns="repeat(auto-fit, minmax(12rem, 1fr))">
          <s-date-field ref={startRef} label="Start date" />
          <s-date-field ref={endRef} label="End date" error={customError ?? undefined} />
        </s-grid>
      )}
    </s-stack>
  );
}
