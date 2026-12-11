"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { DEFAULT_RESOURCE } from "@/lib/polish/fill-table/derive-list-page-config";
import { generateConfigFile } from "@/lib/polish/fill-table/generate-config-file";
import { toSentenceCase } from "@/registry/extend-shopify/blocks/list-page/format-cell-value";
import { type Resource } from "@/registry/extend-shopify/blocks/list-page/list-page-types";

import { useTableDataSender } from "../_lib/use-table-data-sender";
import { describePastedPage } from "../_templates/pasted-notes";
import { readPastedTable } from "../_templates/pasted-table";
import { PREVIEW_DEFINITIONS, PREVIEW_WIDTHS, toSearchString, type PreviewSelection } from "../_templates/preview-definitions";
import { applyWorstCase, findWorstCase, WORST_CASES, type WorstCaseKey } from "../_templates/worst-case-rows";
import { CodePanel, type CodePanelFile } from "./code-panel";
import { CopyButton } from "./copy-button";
import { PasteJsonPanel } from "./paste-json-panel";
import { PreviewFrame } from "./preview-frame";
import { SegmentedControl } from "./segmented-control";

const CONFIG_FILE_TARGET = "components/list-page/list-page-config.ts";
const FILTER_STATE = "no-matches";
const EMPTY_RESOURCE: Resource = { singular: "", plural: "" };

export type KeptException = { ruleId: string; reason: string };

export function TemplateWorkbench({
  name,
  title,
  agentPrompt,
  files,
  fillTableFiles,
  notes,
  keptExceptions,
  initialSelection,
  initialWidth,
}: {
  name: string;
  title: string;
  agentPrompt: string;
  files: CodePanelFile[];
  /** Set when the template takes pasted data: its code without the sample resource. */
  fillTableFiles?: CodePanelFile[];
  notes: string[];
  keptExceptions: KeptException[];
  initialSelection: PreviewSelection;
  initialWidth: string;
}) {
  const definition = PREVIEW_DEFINITIONS[name];
  const [selection, setSelection] = useState(initialSelection);
  const [width, setWidth] = useState(initialWidth);
  const [pastedText, setPastedText] = useState("");
  const [typedResource, setTypedResource] = useState(EMPTY_RESOURCE);
  const [worstCase, setWorstCase] = useState<WorstCaseKey>(WORST_CASES[0].key);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const resource = useMemo<Resource>(
    () => ({
      singular: typedResource.singular.trim() || DEFAULT_RESOURCE.singular,
      plural: typedResource.plural.trim() || DEFAULT_RESOURCE.plural,
    }),
    [typedResource],
  );
  const pastedTable = useMemo(() => readPastedTable(pastedText, resource), [pastedText, resource]);
  const pasted = pastedTable.outcome === "rows" ? pastedTable : null;

  // No search and no filters means nothing can fail to match.
  const canShowNoMatches = pasted === null || pasted.config.searchKeys.length > 0 || pasted.config.filters.length > 0;
  const state = !canShowNoMatches && selection.state === FILTER_STATE ? definition.states[0].key : selection.state;
  const states = canShowNoMatches ? definition.states : definition.states.filter((choice) => choice.key !== FILTER_STATE);
  const isWorstCase = state === "worst-case";

  const dataset = useMemo(() => {
    if (!pasted) return null;
    const rows = isWorstCase ? applyWorstCase(worstCase, pasted.rows, pasted.config.columns) : pasted.rows;
    return { config: pasted.config, rows };
  }, [pasted, isWorstCase, worstCase]);
  useTableDataSender(iframeRef, dataset);

  const shownFiles = useMemo(
    () =>
      pasted && fillTableFiles
        ? [{ target: CONFIG_FILE_TARGET, content: generateConfigFile(pasted.config) }, ...fillTableFiles]
        : files,
    [pasted, fillTableFiles, files],
  );
  const shownNotes = pasted ? describePastedPage(pasted.config, pasted.rows.length) : notes;

  // Keep the page address in step with the switches, so a link opens the same view. Pasted data never goes in it.
  useEffect(() => {
    window.history.replaceState(null, "", `?${toSearchString(selection, { width })}`);
  }, [selection, width]);

  const previewParameters = toSearchString({ ...selection, state }, pasted ? { source: "pasted" } : {});

  return (
    <div className="flex flex-col gap-6">
      {fillTableFiles && (
        <PasteJsonPanel
          text={pastedText}
          status={pastedTable}
          resource={typedResource}
          onChange={setPastedText}
          onResourceChange={setTypedResource}
          onReset={() => {
            setPastedText("");
            setTypedResource(EMPTY_RESOURCE);
          }}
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
            {pasted && isWorstCase && (
              <SegmentedControl
                label="Worst case"
                choices={[...WORST_CASES]}
                value={worstCase}
                onChange={(chosen) => setWorstCase(findWorstCase(chosen) ?? worstCase)}
              />
            )}
            {!pasted &&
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
          currentNavItem={definition.currentNavItem}
          navLabel={pasted ? toSentenceCase(pasted.config.resource.plural) : definition.navLabel}
          iframeRef={iframeRef}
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
        <CodePanel key={pasted ? "pasted" : "template"} files={shownFiles} />
      </section>

      <section aria-label="Notes" className="flex flex-col gap-2 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Notes</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {shownNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        {keptExceptions.length > 0 && (
          <>
            <h3 className="mt-2 font-(--es-font-weight-bold)">Kept exceptions</h3>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {keptExceptions.map((exception) => (
                <li key={exception.ruleId}>
                  <span className="font-(--es-font-weight-medium)">{exception.ruleId}</span> {exception.reason}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
