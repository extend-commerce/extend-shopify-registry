import { type DesignFlag } from "./design-flag";

const ADMIN_CHECKLIST_REMINDER =
  'This check covers the lint rules only. Still answer the design checklist (get_rules with topic "checklists").';

type RenderOptions = {
  /** The closing reminder. It defaults to the admin one. */
  reminder?: string;
  /** A line about checks that did not run. It goes before the reminder. */
  skippedNote?: string | null;
};

function renderFlag(flag: DesignFlag, index: number): string {
  return [
    `${index + 1}. ${flag.ruleId} at line ${flag.line}, column ${flag.column}: ${flag.message}`,
    `   Found: ${flag.found}`,
    `   Fix: ${flag.fixHint}`,
  ].join("\n");
}

export function renderDesignFlags(flags: DesignFlag[], options: RenderOptions = {}): string {
  const { reminder = ADMIN_CHECKLIST_REMINDER, skippedNote = null } = options;
  const noteLines = skippedNote === null ? [] : [skippedNote, ""];
  if (flags.length === 0) return ["No design rule flags found.", "", ...noteLines, reminder, ""].join("\n");
  const count = flags.length === 1 ? "1 design rule flag" : `${flags.length} design rule flags`;
  return [
    `${count}. Fix each one, or write a justified exception in the PR.`,
    "",
    ...flags.map(renderFlag),
    "",
    ...noteLines,
    reminder,
    "",
  ].join("\n");
}
