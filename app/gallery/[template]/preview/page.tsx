import { notFound } from "next/navigation";

import { findTemplate } from "@/lib/polish/templates/catalogue";
import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";

import { parseHostWidth } from "../../_extensions/frames/frame-width";
import { ExtensionPreviewHost } from "../../_extensions/runtime/extension-preview-host";
import { readBundleUrl, resolveHostLayout } from "../../_extensions/runtime/host-layout";
import { findExtensionScenario } from "../../_extensions/scenarios/find-extension-scenario";
import { parsePosDevice } from "../../_pos/frames/pos-device";
import { PosPreviewHost } from "../../_pos/runtime/pos-preview-host";
import { parseLookMode } from "../../_pos/look/pos-look-tokens";
import { findPosScenario } from "../../_pos/scenarios/find-pos-scenario";
import { firstSearchValue } from "../../_pos/scenarios/pos-scenario";
import { PolarisReadyGate } from "../../_components/polaris-ready-gate";
import { PolarisScript } from "../../_lib/polaris-script";
import { PREVIEW_DEFINITIONS, parseSelection, type SearchParamValues } from "../../_templates/preview-definitions";
import { TemplatePreview } from "../../_templates/preview-renderers";

// The live preview, on its own page so the gallery can show it in an iframe: Shopify's components
// answer to the viewport width, so only a real narrow viewport shows the mobile layout.
export default async function TemplatePreviewPage({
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
      <PosPreviewHost
        scenario={posScenario}
        stateKey={firstSearchValue(posQuery.state)}
        device={parsePosDevice(firstSearchValue(posQuery.device))}
        mode={parseLookMode(firstSearchValue(posQuery.mode))}
        entryBaseUrl={`/gallery-pos/${template}/`}
      />
    );
  }
  const extensionScenario = await findExtensionScenario(template);
  if (extensionScenario) {
    const extensionQuery = await searchParams;
    return (
      <ExtensionPreviewHost
        scenario={extensionScenario}
        stateKey={firstSearchValue(extensionQuery.state)}
        width={parseHostWidth(firstSearchValue(extensionQuery.width))}
        entryBaseUrl={readBundleUrl(resolveHostLayout(extensionScenario), template)}
      />
    );
  }
  const definition = PREVIEW_DEFINITIONS[template];
  if (!definition) notFound();
  const query = await searchParams;
  const selection = parseSelection(definition, query);
  const takesPastedData = findTemplate(REGISTERED_TEMPLATES, template)?.fillTable !== undefined;
  const isPasted = takesPastedData && query.source === "pasted";

  return (
    <div className="min-h-svh bg-(--es-bg)">
      <PolarisScript />
      <PolarisReadyGate>
        <TemplatePreview name={template} selection={selection} isPasted={isPasted} />
      </PolarisReadyGate>
    </div>
  );
}
