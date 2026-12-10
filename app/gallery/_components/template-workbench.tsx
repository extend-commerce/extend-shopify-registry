"use client";

import { useEffect, useState } from "react";

import { PREVIEW_DEFINITIONS, PREVIEW_WIDTHS, toSearchString, type PreviewSelection } from "../_templates/preview-definitions";
import { CodePanel, type CodePanelFile } from "./code-panel";
import { CopyButton } from "./copy-button";
import { PreviewFrame } from "./preview-frame";
import { SegmentedControl } from "./segmented-control";

export function TemplateWorkbench({
  name,
  title,
  agentPrompt,
  files,
  initialSelection,
  initialWidth,
}: {
  name: string;
  title: string;
  agentPrompt: string;
  files: CodePanelFile[];
  initialSelection: PreviewSelection;
  initialWidth: string;
}) {
  const definition = PREVIEW_DEFINITIONS[name];
  const [selection, setSelection] = useState(initialSelection);
  const [width, setWidth] = useState(initialWidth);

  // Keep the page address in step with the switches, so a link opens the same view.
  useEffect(() => {
    window.history.replaceState(null, "", `?${toSearchString(selection, { width })}`);
  }, [selection, width]);

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Preview" className="flex flex-col gap-4 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <SegmentedControl
              label="State"
              choices={definition.states}
              value={selection.state}
              onChange={(state) => setSelection((current) => ({ ...current, state }))}
            />
            {definition.options.map((option) => (
              <SegmentedControl
                key={option.key}
                label={option.label}
                choices={option.choices}
                value={selection.options[option.key]}
                onChange={(choice) =>
                  setSelection((current) => ({ ...current, options: { ...current.options, [option.key]: choice } }))
                }
              />
            ))}
          </div>
          <SegmentedControl label="Width" choices={PREVIEW_WIDTHS} value={width} onChange={setWidth} />
        </div>
        <PreviewFrame
          title={`${title} preview`}
          src={`/gallery/${name}/preview?${toSearchString(selection)}`}
          isMobile={width === "mobile"}
          currentNavItem={definition.currentNavItem}
        />
        {definition.stateHints?.[selection.state] && (
          <p className="text-(color:--es-text-secondary)">{definition.stateHints[selection.state]}</p>
        )}
      </section>

      <section aria-label="Code" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Code</h2>
          <CopyButton label="Copy prompt for your agent" text={agentPrompt} />
        </div>
        <CodePanel files={files} />
      </section>
    </div>
  );
}
