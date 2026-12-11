const NUMBERED_QUESTION = /^\d+\. (.+)$/;

export type Checklists = {
  intro: string;
  copy: string[];
  design: string[];
};

const SECTION_HEADINGS = {
  copy: "## Copy checklist",
  design: "## Design checklist",
} as const;

function readQuestions(lines: string[], heading: string): string[] {
  const start = lines.indexOf(heading);
  if (start === -1) throw new Error(`The checklists have no "${heading}" section`);
  const questions: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("## ")) break;
    const question = NUMBERED_QUESTION.exec(line);
    if (question) questions.push(question[1]);
  }
  if (questions.length === 0) throw new Error(`"${heading}" has no questions`);
  return questions;
}

export function parseChecklists(markdown: string): Checklists {
  const lines = markdown.split("\n");
  const firstSection = lines.findIndex((line) => line.startsWith("## "));
  const intro = lines.slice(1, firstSection).join("\n").trim();
  return {
    intro,
    copy: readQuestions(lines, SECTION_HEADINGS.copy),
    design: readQuestions(lines, SECTION_HEADINGS.design),
  };
}

function renderQuestions(heading: string, questions: string[]): string {
  const numbered = questions.map((question, index) => `${index + 1}. ${question}`);
  return [heading, "", ...numbered, ""].join("\n");
}

export function renderChecklistsMarkdown(checklists: Checklists): string {
  return [
    "# Checklists",
    "",
    checklists.intro,
    "",
    renderQuestions(SECTION_HEADINGS.copy, checklists.copy),
    renderQuestions(SECTION_HEADINGS.design, checklists.design),
  ].join("\n");
}
