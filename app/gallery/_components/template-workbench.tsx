"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { generateColumnsFile } from "@/lib/polish/fill-table/generate-columns-file";

import { useTableDataSender } from "../_lib/use-table-data-sender";
import { readPastedTable } from "../_templates/pasted-table";
import { PREVIEW_DEFINITIONS, PREVIEW_WIDTHS, toSearchString, type PreviewSelection } from "../_templates/preview-definitions";
import { applyWorstCase, findWorstCase, WORST_CASES, type WorstCaseKey } from "../_templates/worst-case-rows";
import { CodePanel, type CodePanelFile } from "./code-panel";
import { CopyButton } from "./copy-button";
import { PasteJsonPanel } from "./paste-json-panel";
import { PreviewFrame } from "./preview-frame";
import { SegmentedControl } from "./segmented-control";

const COLUMNS_FILE_TARGET = "components/list-page-table/columns.ts";
const FILTER_STATE = "no-matches";

export function TemplateWorkbench({
  name,
  title,
  agentPrompt,
  files,
  tableFiles,
  initialSelection,
  initialWidth,
}: {
  name: string;
  title: string;
  agentPrompt: string;
  files: CodePanelFile[];
  /** Set when the template takes pasted data: the code that shows any columns. */
  tableFiles?: CodePanelFile[];
  initialSelection: PreviewSelection;
  initialWidth: string;
}) {
  const definition = PREVIEW_DEFINITIONS[name];
  const [selection, setSelection] = useState(initialSelection);
  const [width, setWidth] = useState(initialWidth);
  const [pastedText, setPastedText] = useState("");
  const [worstCase, setWorstCase] = useState<WorstCaseKey>(WORST_CASES[0].key);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const pastedTable = useMemo(() => readPastedTable(pastedText), [pastedText]);
  const pastedRows = pastedTable.outcome === "rows" ? pastedTable : null;

  // Pasted data has no filters, so there is no "no matches" state for it.
  const state = pastedRows && selection.state === FILTER_STATE ? definition.states[0].key : selection.state;
  const states = pastedRows ? definition.states.filter((choice) => choice.key !== FILTER_STATE) : definition.states;
  const isWorstCase = state === "worst-case";

  const dataset = useMemo(() => {
    if (!pastedRows) return null;
    const rows = isWorstCase ? applyWorstCase(worstCase, pastedRows.rows, pastedRows.columns) : pastedRows.rows;
    return { columns: pastedRows.columns, rows };
  }, [pastedRows, isWorstCase, worstCase]);
  useTableDataSender(iframeRef, dataset);

  const shownFiles = useMemo(
    () =>
      pastedRows && tableFiles
        ? [{ target: COLUMNS_FILE_TARGET, content: generateColumnsFile(pastedRows.columns) }, ...tableFiles]
        : files,
    [pastedRows, tableFiles, files],
  );

  // Keep the page address in step with the switches, so a link opens the same view. Pasted data never goes in it.
  useEffect(() => {
    window.history.replaceState(null, "", `?${toSearchString(selection, { width })}`);
  }, [selection, width]);

  const previewParameters = toSearchString({ ...selection, state }, pastedRows ? { source: "pasted" } : {});

  return (
    <div className="flex flex-col gap-6">
      {tableFiles && (
        <PasteJsonPanel
          text={pastedText}
          status={pastedTable}
          onChange={setPastedText}
          onReset={() => setPastedText("")}
        />
      )}

      <section aria-label="Preview" className="flex flex-col gap-4 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <SegmentedControl
              label="State"
              choices={states}
              value={state}
              onChange={(chosen) => setSelection((current) => ({ ...current, state: chosen }))}
            />
            {pastedRows && isWorstCase && (
              <SegmentedControl
                label="Worst case"
                choices={[...WORST_CASES]}
                value={worstCase}
                onChange={(chosen) => setWorstCase(findWorstCase(chosen) ?? worstCase)}
              />
            )}
            {!pastedRows &&
              definition.options.map((option) => (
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
          src={`/gallery/${name}/preview?${previewParameters}`}
          isMobile={width === "mobile"}
          iframeRef={iframeRef}
        />
      </section>

      <section aria-label="Code" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Code</h2>
          <CopyButton label="Copy prompt for your agent" text={agentPrompt} />
        </div>
        <CodePanel key={pastedRows ? "pasted" : "template"} files={shownFiles} />
      </section>
    </div>
  );
}
