import { RULE_ID_PATTERN, ruleSchema, type RuleTopic, type RulesFile } from "./schema";

const RULE_HEADING = /^## (.+)$/;
const FIELD_LINE = /^- (Check|Surfaces|Rule|Reason|Source): (.+)$/;
const SOURCE_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

type RuleBlock = { id: string; lines: string[] };

function splitIntoBlocks(lines: string[]): { introLines: string[]; blocks: RuleBlock[] } {
  const introLines: string[] = [];
  const blocks: RuleBlock[] = [];
  for (const line of lines.slice(1)) {
    const heading = RULE_HEADING.exec(line);
    if (heading && RULE_ID_PATTERN.test(heading[1])) {
      blocks.push({ id: heading[1], lines: [] });
      continue;
    }
    const currentBlock = blocks.at(-1);
    if (currentBlock) currentBlock.lines.push(line);
    else introLines.push(line);
  }
  return { introLines, blocks };
}

function readFields(block: RuleBlock): Map<string, string> {
  const fields = new Map<string, string>();
  for (const line of block.lines) {
    const field = FIELD_LINE.exec(line);
    if (field) fields.set(field[1], field[2]);
  }
  return fields;
}

function parseSources(sourceLine: string): { label: string; url: string }[] {
  return [...sourceLine.matchAll(SOURCE_LINK)].map((match) => ({
    label: match[1],
    url: match[2],
  }));
}

function parseSurfaces(surfacesLine: string | undefined): string[] | undefined {
  return surfacesLine?.split(",").map((surface) => surface.trim());
}

export function parseRulesMarkdown(markdown: string, topic: RuleTopic): RulesFile {
  const { introLines, blocks } = splitIntoBlocks(markdown.split("\n"));
  const rules = blocks.map((block) => {
    const fields = readFields(block);
    const parsed = ruleSchema.safeParse({
      id: block.id,
      topic,
      check: fields.get("Check"),
      surfaces: parseSurfaces(fields.get("Surfaces")),
      text: fields.get("Rule"),
      reason: fields.get("Reason"),
      sources: parseSources(fields.get("Source") ?? ""),
    });
    if (!parsed.success) {
      throw new Error(`Rule ${block.id} in the ${topic} rules is malformed`, {
        cause: parsed.error,
      });
    }
    return parsed.data;
  });
  return { intro: introLines.join("\n").trim(), rules };
}
