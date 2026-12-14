import { type DesignLanguage } from "../check-design/check-design";
import { type DesignFlag } from "../check-design/design-flag";
import { scanScript } from "../check-design/scan-script";
import { createPositionFinder } from "../check-design/source-position";
import { scanJsxTags } from "../check-jsx/scan-jsx-tags";
import { type ExtensionCheck, type ExtensionCheckContext, type ExtensionRawFlag } from "./extension-check";
import { EXTENSION_CHECKS } from "./extension-checks";
import { EXTENSION_TARGETS, findDeprecatedExtensionTarget, findExtensionTarget, type ExtensionTarget, type ExtensionTargetSurface } from "./extension-targets";

export type ExtensionDesignResult = {
  flags: DesignFlag[];
  /** Says which checks did not run and why. null when every check ran. */
  skippedNote: string | null;
};

type TargetLookup =
  | { kind: "none" }
  | { kind: "found"; target: ExtensionTarget }
  | { kind: "other-surface"; target: ExtensionTarget }
  | { kind: "deprecated"; replacements: readonly string[] }
  | { kind: "unknown" };

const SURFACE_LABELS: Record<ExtensionTargetSurface, string> = { checkout: "checkout", "customer-account": "customer account" };
const EXAMPLE_TARGETS: Record<ExtensionTargetSurface, string> = { checkout: "purchase.checkout.block.render", "customer-account": "customer-account.page.render" };

function lookUpTarget(targetName: string | undefined, surface: ExtensionTargetSurface): TargetLookup {
  if (targetName === undefined) return { kind: "none" };
  const target = findExtensionTarget(targetName);
  if (target) return target.surface === surface ? { kind: "found", target } : { kind: "other-surface", target };
  const deprecated = findDeprecatedExtensionTarget(targetName);
  if (deprecated) return { kind: "deprecated", replacements: deprecated.replacements };
  return { kind: "unknown" };
}

function listSkippedRules(surface: ExtensionTargetSurface): string {
  const ruleIds = EXTENSION_CHECKS.filter((check) => check.needsTarget && check.surfaces.includes(surface)).map((check) => check.ruleId);
  return `Skipped: ${ruleIds.join(", ")}.`;
}

function describeSkipped(targetName: string | undefined, lookup: TargetLookup, surface: ExtensionTargetSurface): string | null {
  const skipped = listSkippedRules(surface);
  switch (lookup.kind) {
    case "found":
      return null;
    case "none":
      return `No target given, so the checks that need a target were skipped. Pass target, for example ${EXAMPLE_TARGETS[surface]}. ${skipped}`;
    case "other-surface":
      return `The target "${targetName}" is a ${SURFACE_LABELS[lookup.target.surface]} target, not a ${SURFACE_LABELS[surface]} one, so it does not fit surface "${surface}". Pass surface "${lookup.target.surface}" for it, or give a ${SURFACE_LABELS[surface]} target. ${skipped}`;
    case "deprecated": {
      const replacement = lookup.replacements.length > 0 ? lookup.replacements.join(" or ") : "the current target name";
      return `The target "${targetName}" is deprecated. Use ${replacement}. The checks that need a target were skipped. ${skipped}`;
    }
    case "unknown": {
      const known = EXTENSION_TARGETS.filter((target) => target.surface === surface).map((target) => target.name).join(", ");
      return `The target "${targetName}" is not one Polish knows, so the checks that need a target were skipped. ${skipped} Known ${SURFACE_LABELS[surface]} targets: ${known}.`;
    }
  }
}

function runCheck(check: ExtensionCheck, context: ExtensionCheckContext, lookup: TargetLookup): ExtensionRawFlag[] {
  if (!check.surfaces.includes(context.surface)) return [];
  if (!check.needsTarget) return check.run(context);
  return lookup.kind === "found" ? check.run(context, lookup.target) : [];
}

function locateFlags(code: string, rawFlags: ExtensionRawFlag[]): DesignFlag[] {
  const locate = createPositionFinder(code);
  const seen = new Set<string>();
  return rawFlags
    .filter((flag) => {
      const key = `${flag.ruleId}:${flag.offset}:${flag.found}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((first, second) => first.offset - second.offset)
    .map(({ offset, ...flag }): DesignFlag => ({ ...flag, ...locate(offset) }));
}

function createCssFileFlag(): DesignFlag {
  return {
    ruleId: "EXT-TGT-13",
    line: 1,
    column: 1,
    found: "A CSS file",
    message: "Checkout and customer account extensions take no CSS.",
    fixHint: "Delete the file. The merchant's checkout settings draw the brand.",
  };
}

/**
 * Finds the checkout and customer account lint rules that code breaks. A check runs only for the surfaces its rule
 * names. A check that needs a target runs only when `target` is a current target of the same surface.
 */
export function checkExtensionDesign({
  code,
  target: targetName,
  surface,
  language,
}: {
  code: string;
  target?: string;
  surface: ExtensionTargetSurface;
  language?: DesignLanguage;
}): ExtensionDesignResult {
  if (language === "css") return { flags: [createCssFileFlag()], skippedNote: null };
  const lookup = lookUpTarget(targetName, surface);
  const context: ExtensionCheckContext = { source: code, script: scanScript(code), tags: scanJsxTags(code), surface };
  const rawFlags = EXTENSION_CHECKS.flatMap((check) => runCheck(check, context, lookup));
  return { flags: locateFlags(code, rawFlags), skippedNote: describeSkipped(targetName, lookup, surface) };
}
