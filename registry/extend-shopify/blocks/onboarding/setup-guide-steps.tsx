"use client";

import { useEffect, useRef } from "react";

import { useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { type SetupStep } from "./setup-guide-model";

// The step is complete when the app says so, so the checkbox follows the app. If the app ignores a tick,
// the checkbox goes back, because the browser has already flipped it by the time the app answers.
function StepCheckbox({
  label,
  isChecked,
  onToggle,
}: {
  label: string;
  isChecked: boolean;
  onToggle: (isChecked: boolean) => void;
}) {
  const ref = useRef<HTMLElementTagNameMap["s-checkbox"]>(null);
  const isCheckedRef = useRef(isChecked);
  useEffect(() => {
    isCheckedRef.current = isChecked;
  });

  useWcEvent(ref, "change", () => {
    onToggle(ref.current?.checked ?? false);
    queueMicrotask(() => {
      if (ref.current) ref.current.checked = isCheckedRef.current;
    });
  });
  useWcProperty(ref, "s-checkbox", "checked", isChecked);
  return <s-checkbox ref={ref} label={label} />;
}

// s-progress reads value and max as properties, and React renders before the element is defined.
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const ref = useRef<HTMLElementTagNameMap["s-progress"]>(null);
  useWcProperty(ref, "s-progress", "max", max);
  useWcProperty(ref, "s-progress", "value", value);
  return <s-progress ref={ref} accessibilityLabel={label} />;
}

function StepDetails({ step, isComplete }: { step: SetupStep; isComplete: boolean }) {
  return (
    <s-grid
      gridTemplateColumns={step.imageUrl ? "1fr auto" : "1fr"}
      gap="base"
      alignItems="center"
      paddingInlineStart="large-200"
    >
      <s-stack gap="small-200">
        <s-paragraph color="subdued">{step.description}</s-paragraph>
        <s-stack direction="inline" gap="small-200">
          <s-button variant={isComplete ? "secondary" : "primary"} href={step.actionHref}>
            {step.actionLabel}
          </s-button>
        </s-stack>
      </s-stack>
      {step.imageUrl && (
        <s-box maxBlockSize="80px" maxInlineSize="80px">
          <s-image src={step.imageUrl} alt="" />
        </s-box>
      )}
    </s-grid>
  );
}

// Steps sit straight in the section with a divider between them, not a box around each one.
export function SetupStepRow({
  step,
  isFirst,
  isComplete,
  isOpen,
  onToggleOpen,
  onToggleComplete,
}: {
  step: SetupStep;
  isFirst: boolean;
  isComplete: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleComplete: (isComplete: boolean) => void;
}) {
  return (
    <s-stack gap="small">
      {!isFirst && <s-divider />}
      <s-grid gridTemplateColumns="1fr auto" gap="base" alignItems="center">
        <StepCheckbox label={step.heading} isChecked={isComplete} onToggle={onToggleComplete} />
        <s-button
          variant="tertiary"
          icon={isOpen ? "chevron-up" : "chevron-down"}
          accessibilityLabel={`${isOpen ? "Hide" : "Show"} details for ${step.heading}`}
          onClick={onToggleOpen}
        />
      </s-grid>
      {isOpen && <StepDetails step={step} isComplete={isComplete} />}
    </s-stack>
  );
}
