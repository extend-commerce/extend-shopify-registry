import Link from "next/link";

import { readTemplateCode } from "@/lib/polish/get-template";
import { buildAgentPrompt, readExtensionDetails, type TemplateEntry } from "@/lib/polish/templates/catalogue";
import { readRuleSummaries } from "@/lib/polish/templates/rule-summaries";

import { type CodePanelFile } from "../_components/code-panel";
import { CodeSection } from "../_components/code-section";
import { NotesSection } from "../_components/notes-section";
import { RulesSection } from "../_components/rules-section";
import { firstSearchValue } from "../_pos/scenarios/pos-scenario";
import { ExtensionFramedPreview } from "./frames/extension-framed-preview";
import { parseHostWidth } from "./frames/frame-width";
import { findExtensionState, type ExtensionScenario } from "./scenarios/extension-scenario";

const CONFIG_FILE_NAME = "shopify.extension.toml";
const CONFIG_FILE_NOTE = "Not installed: the CLI writes this file";

type ExtensionEntry = Extract<TemplateEntry, { surface: "checkout" | "customer-account" }>;

function readCodePanelFiles(entry: ExtensionEntry): CodePanelFile[] {
  const details = readExtensionDetails(entry);
  const targetByFile = new Map(details.targets.map(({ target, file }) => [file, target]));
  const codeFiles = readTemplateCode(entry).files.map((file): CodePanelFile => ({ ...file, description: targetByFile.get(file.target) ?? "Locale file" }));
  return [...codeFiles, { target: CONFIG_FILE_NAME, content: details.configSnippet, description: CONFIG_FILE_NOTE }];
}

/** The gallery page of a checkout or customer account template: the framed preview with its states and widths, the code with each file's extension target, the notes and the rules. */
export function ExtensionTemplatePage({ entry, scenario, query }: { entry: ExtensionEntry; scenario: ExtensionScenario; query: { state?: string | string[]; width?: string | string[] } }) {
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

      <ExtensionFramedPreview
        name={entry.name}
        states={scenario.states}
        initialState={findExtensionState(scenario, firstSearchValue(query.state)).key}
        initialWidth={parseHostWidth(firstSearchValue(query.width))}
      />

      <CodeSection files={readCodePanelFiles(entry)} agentPrompt={buildAgentPrompt(entry)} />

      <NotesSection notes={entry.notes} keptExceptions={entry.keptExceptions} />
      <RulesSection rules={readRuleSummaries(entry.ruleIds)} idColumn="long" />
    </>
  );
}
