import { type ScriptScan } from "../check-design/scan-script";
import { type PosTarget } from "./pos-targets";
import { type JsxTag } from "./scan-jsx-tags";

export type PosRawFlag = {
  ruleId: string;
  offset: number;
  found: string;
  message: string;
  fixHint: string;
};

export type PosCheckContext = {
  source: string;
  /** The source with comments and string bodies blanked, and the string literals. */
  script: ScriptScan;
  tags: JsxTag[];
};

export type PosCheck =
  | { ruleId: string; needsTarget: false; run: (context: PosCheckContext) => PosRawFlag[] }
  | { ruleId: string; needsTarget: true; run: (context: PosCheckContext, target: PosTarget) => PosRawFlag[] };

export function describeTag(tag: JsxTag): string {
  return `<${tag.name}>`;
}
