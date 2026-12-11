"use client";

import { useRef, useState } from "react";

import { useElementId, useWcEvent, useWcProperty } from "@/registry/extend-shopify/hooks/use-wc";

import { type ViewControls } from "./list-page";
import {
  ALL_VIEW_ID,
  CUSTOM_VIEW_ID,
  getAllViewParameters,
  getSelectedViewId,
  toViewParameters,
  toViewQuery,
  type SavedView,
  type SavedViewParameters,
} from "./saved-views-query";

type PopoverElement = HTMLElementTagNameMap["s-popover"] & { hideOverlay: () => void };

export type SavedViewsProps = ViewControls & {
  views: SavedView[];
  /** Persist the view through your backend. A view that only lives in the browser disappears on another device. */
  onCreateView: (name: string, parameters: SavedViewParameters) => Promise<void>;
};

export function SavedViews({ config, query, replaceQuery, views, onCreateView }: SavedViewsProps) {
  const createViewPopoverId = useElementId("create-view-popover");
  const selectRef = useRef<HTMLElementTagNameMap["s-select"]>(null);
  const popoverRef = useRef<PopoverElement>(null);
  const nameFieldRef = useRef<HTMLElementTagNameMap["s-text-field"]>(null);
  const [viewName, setViewName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const selectedViewId = getSelectedViewId(query, views, config);
  const isNameMissing = viewName.trim() === "";

  useWcProperty(selectRef, "s-select", "value", selectedViewId);
  useWcProperty(nameFieldRef, "s-text-field", "value", viewName);
  useWcEvent(selectRef, "change", () => {
    const chosenId = selectRef.current?.value;
    if (chosenId === ALL_VIEW_ID) {
      replaceQuery(toViewQuery(getAllViewParameters(config)));
      return;
    }
    const chosenView = views.find((view) => view.id === chosenId);
    if (chosenView) replaceQuery(toViewQuery(chosenView.parameters));
  });
  useWcEvent(nameFieldRef, "input", () => {
    setViewName(nameFieldRef.current?.value ?? "");
    setHasSaveFailed(false);
  });

  function closePopover(): void {
    popoverRef.current?.hideOverlay();
    setViewName("");
    setHasSaveFailed(false);
  }

  async function saveView(): Promise<void> {
    if (isNameMissing) return;
    setIsSaving(true);
    try {
      await onCreateView(viewName.trim(), toViewParameters(query));
      closePopover();
    } catch {
      setHasSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <s-stack direction="inline" gap="small-200" alignItems="center">
      <s-select ref={selectRef} label="Saved view" labelAccessibilityVisibility="exclusive">
        <s-option value={ALL_VIEW_ID}>{`All ${config.resource.plural}`}</s-option>
        {selectedViewId === CUSTOM_VIEW_ID && <s-option value={CUSTOM_VIEW_ID}>Custom</s-option>}
        {views.map((view) => (
          <s-option key={view.id} value={view.id}>
            {view.name}
          </s-option>
        ))}
      </s-select>
      {selectedViewId === CUSTOM_VIEW_ID && (
        <s-button variant="tertiary" commandFor={createViewPopoverId}>
          Save as view
        </s-button>
      )}
      <s-popover ref={popoverRef} id={createViewPopoverId} inlineSize="320px">
        <s-box padding="base">
          <s-stack gap="base">
            <s-text-field
              ref={nameFieldRef}
              label="View name"
              error={hasSaveFailed ? "View couldn’t be saved" : undefined}
            />
            <s-button-group>
              <s-button slot="secondary-actions" variant="secondary" onClick={closePopover}>
                Cancel
              </s-button>
              <s-button
                slot="primary-action"
                variant="primary"
                loading={isSaving}
                disabled={isNameMissing}
                onClick={saveView}
              >
                Save view
              </s-button>
            </s-button-group>
            {isNameMissing && <s-text color="subdued">Enter a view name</s-text>}
          </s-stack>
        </s-box>
      </s-popover>
    </s-stack>
  );
}
