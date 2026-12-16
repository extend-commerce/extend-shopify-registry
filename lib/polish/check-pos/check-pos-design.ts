import { type DesignLanguage } from "../check-design/check-design";
import { type DesignFlag } from "../check-design/design-flag";
import { scanScript } from "../check-design/scan-script";
import { createPositionFinder } from "../check-design/source-position";
import { createCssFileFlag } from "./check-no-css";
import { POS_CHECKS } from "./pos-checks";
import { type PosCheck, type PosCheckContext, type PosRawFlag } from "./pos-check";
import { findPosTarget, POS_TARGET_NAMES, type PosTarget } from "./pos-targets";
import { scanJsxTags } from "./scan-jsx-tags";

export type PosDesignResult = {
  flags: DesignFlag[];
  /** Says which checks did not run and why. null when every check ran. */
  skippedNote: string | null;
};

const NO_TARGET_NOTE =
  "No target given, so the allowed components, one tile, one menu item button and target-only API checks were skipped. Pass target, for example pos.home.tile.render.";

function describeSkippedChecks(): string {
  const skippedRuleIds = POS_CHECKS.filter((check) => check.needsTarget).map((check) => check.ruleId);
  return `Skipped: ${skippedRuleIds.join(", ")}.`;
}

function describeSkipped(targetName: string | undefined): string | null {
  if (targetName === undefined) return `${NO_TARGET_NOTE} ${describeSkippedChecks()}`;
  if (findPosTarget(targetName) !== null) return null;
  return `The target "${targetName}" is not one Polish knows, so the checks that need a target were skipped. ${describeSkippedChecks()} Known targets: ${POS_TARGET_NAMES.join(", ")}.`;
}

function runCheck(check: PosCheck, context: PosCheckContext, target: PosTarget | null): PosRawFlag[] {
  if (!check.needsTarget) return check.run(context);
  return target === null ? [] : check.run(context, target);
}

function removeDuplicates(flags: PosRawFlag[]): PosRawFlag[] {
  const seen = new Set<string>();
  return flags.filter((flag) => {
    const key = `${flag.ruleId}:${flag.offset}:${flag.found}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Finds the POS lint design rules that code breaks. The checks that need to know the extension
 * target run only when `target` names a target Polish knows. No CSS or admin check runs on POS code.
 * A file passed as `language: "css"` gets one flag for the whole file, because POS takes no CSS.
 */
export function checkPosDesign({ code, target: targetName, language }: { code: string; target?: string; language?: DesignLanguage }): PosDesignResult {
  if (language === "css") return { flags: [createCssFileFlag()], skippedNote: null };
  const target = targetName === undefined ? null : findPosTarget(targetName);
  const context: PosCheckContext = { source: code, script: scanScript(code), tags: scanJsxTags(code) };
  const locate = createPositionFinder(code);
  const flags = removeDuplicates(POS_CHECKS.flatMap((check) => runCheck(check, context, target)))
    .sort((first, second) => first.offset - second.offset)
    .map(({ offset, ...flag }): DesignFlag => ({ ...flag, ...locate(offset) }));
  return { flags, skippedNote: describeSkipped(targetName) };
}
