import { readBuiltRulesMarkdown } from "../built-registry";
import { type Surface } from "../surface";
import { parseRulesMarkdown } from "./parse-rules";
import { RULE_TOPICS } from "./schema";

const POS_RULE_ID_PREFIX = "POS-";

let surfacesByRuleId: Map<string, readonly Surface[]> | undefined;

function readSurfacesByRuleId(): Map<string, readonly Surface[]> {
  const entries = RULE_TOPICS.flatMap((topic) =>
    parseRulesMarkdown(readBuiltRulesMarkdown(topic), topic).rules.map(
      (rule): [string, readonly Surface[]] => [rule.id, rule.surfaces],
    ),
  );
  return new Map(entries);
}

/**
 * The surfaces a rule applies to, read from the built rule files, so those files stay the one place
 * that says what applies where. A POS rule whose file is not built yet counts as POS only.
 */
export function getRuleSurfaces(ruleId: string): readonly Surface[] {
  surfacesByRuleId ??= readSurfacesByRuleId();
  const surfaces = surfacesByRuleId.get(ruleId);
  if (surfaces) return surfaces;
  if (ruleId.startsWith(POS_RULE_ID_PREFIX)) return ["pos"];
  throw new Error(`There is no rule ${ruleId} in the built rule files`);
}

export function doesRuleApplyToSurface(ruleId: string, surface: Surface): boolean {
  return getRuleSurfaces(ruleId).includes(surface);
}
