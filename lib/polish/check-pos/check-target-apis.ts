import { type PosCheck, type PosRawFlag } from "./pos-check";

const TARGET_ONLY_API = /\bshopify\s*\??\.\s*(navigation|scanner)\b|\{[^{}]*\b(navigation|scanner)\b[^{}]*\}\s*=\s*shopify\b/g;
// The Navigation API is also a global, as Shopify's docs and templates write it: navigation.navigate("screen").
const GLOBAL_NAVIGATION = /(?<![\w$.])(?:(?:window|globalThis|self)\s*\??\.\s*)?(navigation)\s*\??\.\s*(?:navigate|back|currentEntry|addEventListener|removeEventListener)\b/g;
// A file that declares or imports its own `navigation` does not use the global.
const OWN_NAVIGATION = /\b(?:const|let|var|function)\s+navigation\b|\bimport\b[^;]*\bnavigation\b[^;]*\bfrom\b/;

function findTargetOnlyUses(code: string): RegExpExecArray[] {
  const globalUses = OWN_NAVIGATION.test(code) ? [] : code.matchAll(GLOBAL_NAVIGATION);
  return [...code.matchAll(TARGET_ONLY_API), ...globalUses];
}

export const checkTargetOnlyApis: PosCheck = {
  ruleId: "POS-TGT-08",
  needsTarget: true,
  run: ({ script }, target): PosRawFlag[] => {
    if (target.kind === "modal") return [];
    return findTargetOnlyUses(script.code).map((match) => {
      const apiName = match[1] ?? match[2];
      return {
        ruleId: "POS-TGT-08",
        offset: match.index,
        found: match[0].trim(),
        message: `The ${apiName} API works only on modal action targets. ${target.name} is not one.`,
        fixHint: `Move the work that needs ${apiName} into the modal target, and open it from here with shopify.action.presentModal().`,
      };
    });
  },
};
