import Link from "next/link";

import { readTemplateCode } from "@/lib/polish/get-template";
import { buildAgentPrompt, readPosDetails, type TemplateEntry } from "@/lib/polish/templates/catalogue";
import { readRuleSummaries } from "@/lib/polish/templates/rule-summaries";

import { CodePanel, type CodePanelFile } from "../_components/code-panel";
import { CopyButton } from "../_components/copy-button";
import { NotesSection } from "../_components/notes-section";
import { RulesSection } from "../_components/rules-section";
import { PosFramedPreview } from "./frames/pos-framed-preview";
import { parsePosDevice } from "./frames/pos-device";
import { parseLookMode } from "./look/pos-look-tokens";
import { findScenarioState, firstSearchValue } from "./scenarios/pos-scenario";
import { type PosScenario } from "./scenarios/pos-scenario";

const CONFIG_FILE_NAME = "shopify.extension.toml";
const CONFIG_FILE_NOTE = "Not installed: the CLI writes this file";

function readCodePanelFiles(entry: TemplateEntry): CodePanelFile[] {
  const details = readPosDetails(entry);
  const builtFiles = readTemplateCode(entry).files;
  const targetByFile = new Map(details.targets.map(({ target, file }) => [file, target]));
  const codeFiles = builtFiles.map((file): CodePanelFile => {
    const extensionTarget = targetByFile.get(file.target);
    return { ...file, description: extensionTarget ?? "Locale file" };
  });
  return [...codeFiles, { target: CONFIG_FILE_NAME, content: details.configSnippet, description: CONFIG_FILE_NOTE }];
}

/** The gallery page of a POS template: the device frame with its states, the code with each file's extension target, the notes and the rules. */
export function PosTemplatePage({
  entry,
  scenario,
  query,
}: {
  entry: TemplateEntry;
  scenario: PosScenario;
  query: { state?: string | string[]; device?: string | string[]; mode?: string | string[] };
}) {
  return (
    <>
      <header className="flex flex-col gap-1">
        <Link
          href="/gallery"
          className="w-fit text-(color:--es-text-link) outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:underline"
        >
          Templates
        </Link>
        <h1 className="text-[1.25rem] leading-7 font-(--es-font-weight-bold)">{entry.title}</h1>
        <p className="max-w-[48rem] text-(color:--es-text-secondary)">{entry.whenToUse}</p>
      </header>

      <PosFramedPreview
        name={entry.name}
        states={scenario.states}
        initialState={findScenarioState(scenario, firstSearchValue(query.state)).key}
        initialDevice={parsePosDevice(firstSearchValue(query.device))}
        initialMode={parseLookMode(firstSearchValue(query.mode))}
      />

      <section aria-label="Code" className="flex flex-col gap-3 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Code</h2>
          <CopyButton label="Copy prompt for your agent" text={buildAgentPrompt(entry)} />
        </div>
        <CodePanel files={readCodePanelFiles(entry)} />
      </section>

      <NotesSection notes={entry.notes} keptExceptions={entry.keptExceptions} />
      <RulesSection rules={readRuleSummaries(entry.ruleIds)} idColumn="long" />
    </>
  );
}
