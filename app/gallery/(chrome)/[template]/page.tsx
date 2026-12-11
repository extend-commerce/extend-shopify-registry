import Link from "next/link";
import { notFound } from "next/navigation";

import { readInstalledFiles, readTemplateCode } from "@/lib/polish/get-template";
import { buildAgentPrompt, findTemplate } from "@/lib/polish/templates/catalogue";
import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";
import { readRuleSummaries } from "@/lib/polish/templates/rule-summaries";

import { PosFramedPreview } from "../../_pos/frames/pos-framed-preview";
import { parsePosDevice } from "../../_pos/frames/pos-device";
import { parseLookMode } from "../../_pos/look/pos-look-tokens";
import { findPosScenario } from "../../_pos/scenarios/find-pos-scenario";
import { findScenarioState, firstSearchValue } from "../../_pos/scenarios/pos-scenario";
import { type CodePanelFile } from "../../_components/code-panel";
import { TemplateWorkbench } from "../../_components/template-workbench";
import {
  PREVIEW_DEFINITIONS,
  parseSelection,
  parseWidth,
  type SearchParamValues,
} from "../../_templates/preview-definitions";

export default async function TemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ template: string }>;
  searchParams: Promise<SearchParamValues>;
}) {
  const { template } = await params;
  const posScenario = await findPosScenario(template);
  if (posScenario) {
    const posQuery = await searchParams;
    return (
      <PosFramedPreview
        name={template}
        states={posScenario.states}
        initialState={findScenarioState(posScenario, firstSearchValue(posQuery.state)).key}
        initialDevice={parsePosDevice(firstSearchValue(posQuery.device))}
        initialMode={parseLookMode(firstSearchValue(posQuery.mode))}
      />
    );
  }
  const entry = findTemplate(REGISTERED_TEMPLATES, template);
  const definition = PREVIEW_DEFINITIONS[template];
  if (!entry || !definition) notFound();

  const query = await searchParams;
  const code = readTemplateCode(entry);
  const files: CodePanelFile[] = [
    ...code.files,
    ...code.optionalParts.flatMap(({ part, files: partFiles }) =>
      partFiles.map((file) => ({ ...file, partTitle: part.title })),
    ),
  ];
  const sampleTargets = entry.fillTable?.sampleTargets;
  const fillTableFiles = sampleTargets
    ? readInstalledFiles(entry.codeSource).filter((file) => !sampleTargets.includes(file.target))
    : undefined;
  const rules = readRuleSummaries(entry.ruleIds);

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

      <TemplateWorkbench
        name={entry.name}
        title={entry.title}
        agentPrompt={buildAgentPrompt(entry)}
        files={files}
        fillTableFiles={fillTableFiles}
        notes={entry.notes}
        keptExceptions={entry.keptExceptions}
        initialSelection={parseSelection(definition, query)}
        initialWidth={parseWidth(query.width)}
      />

      <section aria-label="Rules it follows" className="flex flex-col gap-2 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
        <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Rules it follows</h2>
        <ul className="flex flex-col gap-1">
          {rules.map((rule) => (
            <li key={rule.id} className="flex gap-3">
              <span className="w-14 shrink-0 font-(--es-font-weight-medium) tabular-nums">{rule.id}</span>
              <span className="text-(color:--es-text-secondary)">{rule.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
