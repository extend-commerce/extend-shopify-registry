import { type PosCheck, type PosRawFlag } from "./pos-check";

const TARGET_ONLY_API = /\bshopify\s*\??\.\s*(navigation|scanner)\b|\{[^{}]*\b(navigation|scanner)\b[^{}]*\}\s*=\s*shopify\b/g;

export const checkTargetOnlyApis: PosCheck = {
  ruleId: "POS-TGT-08",
  needsTarget: true,
  run: ({ script }, target): PosRawFlag[] => {
    if (target.kind === "modal") return [];
    return [...script.code.matchAll(TARGET_ONLY_API)].map((match) => {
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
