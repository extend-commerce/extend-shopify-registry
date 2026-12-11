"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";

import { type PreviewChoice } from "../_templates/preview-definitions";

// Shopify has no segmented control, so this is a registry-style primitive on Base UI and the --es tokens.
export function SegmentedControl({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: PreviewChoice[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-(color:--es-text-secondary)">{label}</span>
      <ToggleGroup
        aria-label={label}
        value={[value]}
        onValueChange={([chosen]) => {
          if (chosen) onChange(chosen);
        }}
        className="inline-flex max-w-full flex-wrap gap-0.5 rounded-(--es-input-radius) bg-(--es-surface-tertiary) p-0.5"
      >
        {choices.map((choice) => (
          <Toggle
            key={choice.key}
            value={choice.key}
            className="cursor-pointer rounded-md px-3 py-1 font-(--es-font-weight-medium) text-(color:--es-text-secondary) transition-[background-color,box-shadow] duration-150 ease-[cubic-bezier(.19,.91,.38,1)] outline-offset-1 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:bg-(--es-surface-tertiary-hover) data-[pressed]:bg-(--es-surface) data-[pressed]:text-(color:--es-text) data-[pressed]:shadow-(--es-shadow-input) data-[pressed]:fine-hover:bg-(--es-surface)"
          >
            {choice.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}
