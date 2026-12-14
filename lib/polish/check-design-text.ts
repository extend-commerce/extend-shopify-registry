import { checkDesign, type CheckDesignInput } from "./check-design/check-design";
import { renderDesignFlags } from "./check-design/render-design-flags";
import { checkExtensionDesign } from "./check-extension/check-extension-design";
import { checkPosDesign } from "./check-pos/check-pos-design";
import { type Surface } from "./surface";

const POS_CHECKLIST_REMINDER =
  'This check covers the lint rules only. Still answer the POS design checklist (get_rules with topic "checklists" and surface "pos") and run the Shopify Dev MCP\'s validate.';

export type CheckDesignTextInput = CheckDesignInput & { surface?: Surface; target?: string };

function extensionReminder(surface: "checkout" | "customer-account"): string {
  return `This check covers the lint rules only. Still answer the design checklist (get_rules with topic "checklists" and surface "${surface}") and run the Shopify Dev MCP's validate.`;
}

export function checkDesignText({ surface = "admin", target, ...input }: CheckDesignTextInput): string {
  if (surface === "pos") {
    const { flags, skippedNote } = checkPosDesign({ code: input.code, target, language: input.language });
    return renderDesignFlags(flags, { reminder: POS_CHECKLIST_REMINDER, skippedNote });
  }
  if (surface === "checkout" || surface === "customer-account") {
    const { flags, skippedNote } = checkExtensionDesign({ code: input.code, target, surface, language: input.language });
    return renderDesignFlags(flags, { reminder: extensionReminder(surface), skippedNote });
  }
  return renderDesignFlags(checkDesign(input));
}
