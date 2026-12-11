import { type DesignFlag } from "./design-flag";

const CHECKLIST_REMINDER =
  'This check covers the lint rules only. Still answer the design checklist (get_rules with topic "checklists").';

function renderFlag(flag: DesignFlag, index: number): string {
  return [
    `${index + 1}. ${flag.ruleId} at line ${flag.line}, column ${flag.column}: ${flag.message}`,
    `   Found: ${flag.found}`,
    `   Fix: ${flag.fixHint}`,
  ].join("\n");
}

export function renderDesignFlags(flags: DesignFlag[]): string {
  if (flags.length === 0) return `No design rule flags found.\n\n${CHECKLIST_REMINDER}\n`;
  const count = flags.length === 1 ? "1 design rule flag" : `${flags.length} design rule flags`;
  return [
    `${count}. Fix each one, or write a justified exception in the PR.`,
    "",
    ...flags.map(renderFlag),
    "",
    CHECKLIST_REMINDER,
    "",
  ].join("\n");
}
