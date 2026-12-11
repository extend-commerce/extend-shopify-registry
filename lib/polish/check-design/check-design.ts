import { checkCss } from "./check-css";
import { checkScript } from "./check-script";
import { DESIGN_CHECKS, type DesignFlag, type RawFlag } from "./design-flag";
import { createPositionFinder } from "./source-position";

export const DESIGN_LANGUAGES = ["tsx", "jsx", "css"] as const;

export type DesignLanguage = (typeof DESIGN_LANGUAGES)[number];

export type CheckDesignInput = {
  code: string;
  language?: DesignLanguage;
};

const SCRIPT_MARKERS = /\b(?:import|export|const|let|function|return|className)\b|=>|<\/?[A-Za-z]/;

function detectLanguage(code: string): DesignLanguage {
  return SCRIPT_MARKERS.test(code) ? "tsx" : "css";
}

function toFlag(rawFlag: RawFlag, locate: ReturnType<typeof createPositionFinder>): DesignFlag {
  const check = DESIGN_CHECKS[rawFlag.check];
  return { ruleId: check.ruleId, ...locate(rawFlag.offset), found: rawFlag.found, message: check.message, fixHint: check.fixHint };
}

function removeDuplicates(flags: RawFlag[]): RawFlag[] {
  const seen = new Set<string>();
  return flags.filter((flag) => {
    const key = `${flag.check}:${flag.offset}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Finds the lint design rules that code breaks. It is a deterministic text check, not a full
 * parser: see the notes in the MCP tool description for what it does not follow.
 */
export function checkDesign({ code, language }: CheckDesignInput): DesignFlag[] {
  const resolvedLanguage = language ?? detectLanguage(code);
  const rawFlags = resolvedLanguage === "css" ? checkCss(code, 0) : checkScript(code);
  const locate = createPositionFinder(code);
  return removeDuplicates(rawFlags)
    .sort((first, second) => first.offset - second.offset)
    .map((rawFlag) => toFlag(rawFlag, locate));
}
