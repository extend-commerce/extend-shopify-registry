"use client";

import { useEffect, useRef, useState } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { isIsoDate } from "../list-page/format-cell-value";

import { isPresetDays, RANGE_OPTIONS, type ReportRange } from "./report-range";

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
  const [isCustomOpen, setIsCustomOpen] = useState(range.preset === "custom");
  const showCustom = isCustomOpen || range.preset === "custom";
  const selectValue = showCustom ? "custom" : range.preset;

  useEffect(() => {
    if (range.preset !== "custom") setIsCustomOpen(false);
  }, [range.preset]);

  useWcEvent(selectRef, "change", () => {
    const chosen = selectRef.current?.value ?? "";
    if (isPresetDays(chosen)) {
      setIsCustomOpen(false);
      onRangeChange({ preset: chosen });
      return;
    }
    if (chosen === "custom") setIsCustomOpen(true);
  });
  useWcProperty(selectRef, "s-select", "value", selectValue);

  // The fields mount only after Custom is chosen, so the listener has to run again then.
  // useWcEvent would miss them: it binds once, while the ref is still empty.
  useEffect(() => {
    if (!showCustom) return;
    const start = startRef.current;
    const end = endRef.current;
    if (!start || !end) return;
    let isCancelled = false;
    const applyValue = () => {
      if (isCancelled || !startRef.current || !endRef.current) return;
      startRef.current.value = range.preset === "custom" ? range.start : "";
      endRef.current.value = range.preset === "custom" ? range.end : "";
    };
    void customElements.whenDefined("s-date-field").then(applyValue);
    const onChange = () => {
      const startValue = startRef.current?.value ?? "";
      const endValue = endRef.current?.value ?? "";
      if (!isIsoDate(startValue) || !isIsoDate(endValue) || startValue > endValue) return;
      onRangeChange({ preset: "custom", start: startValue, end: endValue });
    };
    start.addEventListener("change", onChange);
    end.addEventListener("change", onChange);
    return () => {
      isCancelled = true;
      start.removeEventListener("change", onChange);
      end.removeEventListener("change", onChange);
    };
  }, [showCustom, range, onRangeChange]);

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
          <s-date-field ref={endRef} label="End date" />
        </s-grid>
      )}
    </s-stack>
  );
}
