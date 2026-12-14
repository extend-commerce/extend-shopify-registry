import { checkDesign, type CheckDesignInput } from "./check-design/check-design";
import { renderDesignFlags } from "./check-design/render-design-flags";
import { checkPosDesign } from "./check-pos/check-pos-design";
import { EXTENSION_SURFACE_DESCRIPTIONS } from "./templates/extension-surface";
import { type Surface } from "./surface";

const POS_CHECKLIST_REMINDER =
  'This check covers the lint rules only. Still answer the POS design checklist (get_rules with topic "checklists" and surface "pos") and run the Shopify Dev MCP\'s validate.';

export type CheckDesignTextInput = CheckDesignInput & { surface?: Surface; target?: string };

function describeNoDesignChecks(surface: "checkout" | "customer-account"): string {
  const api = EXTENSION_SURFACE_DESCRIPTIONS[surface].devMcpApi;
  const label = surface === "checkout" ? "checkout" : "customer account";
  return `Polish has no design checks for ${label} yet. Validate each file with the Shopify Dev MCP's \`validate\` (\`api: "${api}"\`, the file's \`extensionTarget\`).\n`;
}

export function checkDesignText({ surface = "admin", target, ...input }: CheckDesignTextInput): string {
  if (surface === "pos") {
    const { flags, skippedNote } = checkPosDesign({ code: input.code, target, language: input.language });
    return renderDesignFlags(flags, { reminder: POS_CHECKLIST_REMINDER, skippedNote });
  }
  if (surface === "checkout" || surface === "customer-account") return describeNoDesignChecks(surface);
  return renderDesignFlags(checkDesign(input));
}
