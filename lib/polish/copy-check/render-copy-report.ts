import { type Surface } from "../surface";
import { type CopyStringReport } from "./find-copy-problems";

function describeString(report: CopyStringReport, position: number): string {
  const role = report.role ? `${report.role} ` : "";
  return `## ${position}. ${role}${JSON.stringify(report.text)}`;
}

function pluralise(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function describeChecklistCall(surface: Surface): string {
  return surface === "pos" ? 'call get_rules with topic "checklists" and surface "pos"' : 'call get_rules with topic "checklists"';
}

export function renderCopyReport(reports: CopyStringReport[], surface: Surface = "admin"): string {
  const flagged = reports.filter((report) => report.problems.length > 0);
  const problemCount = flagged.reduce((total, report) => total + report.problems.length, 0);
  const summary =
    flagged.length === 0
      ? `No problems found in ${pluralise(reports.length, "string")}. The check cannot judge everything, so still answer the copy checklist: ${describeChecklistCall(surface)}.`
      : `${flagged.length} of ${pluralise(reports.length, "string")} have problems (${pluralise(problemCount, "problem")} in all). Fix every problem, or write the reason in the pull request.`;
  const sections = reports.flatMap((report, index) => {
    if (report.problems.length === 0) return [];
    const lines = report.problems.map((problem) => `- ${problem.ruleId}: ${problem.message}\n  Fix: ${problem.fixHint}`);
    return [[describeString(report, index + 1), ...lines].join("\n")];
  });
  const cleanPositions = reports.flatMap((report, index) => (report.problems.length === 0 ? [index + 1] : []));
  const cleanLine = flagged.length > 0 && cleanPositions.length > 0 ? [`No problems in string ${cleanPositions.join(", ")}.`] : [];
  return ["# Copy check", "", summary, ...sections.flatMap((section) => ["", section]), ...cleanLine.flatMap((line) => ["", line]), ""].join("\n");
}
