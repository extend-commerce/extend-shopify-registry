import { type Surface } from "../surface";
import { type Rule } from "./schema";

export function filterRulesBySurface(rules: readonly Rule[], surface: Surface): Rule[] {
  return rules.filter((rule) => rule.surfaces.includes(surface));
}
