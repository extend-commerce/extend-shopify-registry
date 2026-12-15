export type AdminAnswerCase = {
  /** The fixture file's name, without the extension. */
  name: string;
  tool: string;
  args: Record<string, unknown>;
};

const RULE_TOPICS = ["copy", "design", "layout", "tables", "forms", "errors", "empty states", "onboarding"];
const ADMIN_TEMPLATES = ["list-page", "detail-page", "settings-page", "empty-state", "onboarding", "home-page", "create-page", "import-page", "report-page"];

const COPY_WITH_PROBLEMS = {
  strings: [
    { text: "Create Purchase Order", role: "heading" },
    { text: "Seamlessly add a rate card", role: "button" },
    { text: "Search orders", role: "placeholder" },
    { text: "Saved successfully", role: "toast" },
    { text: "Click here to view the order.", role: "body" },
  ],
  appWordList: { terms: [{ preferred: "price list", synonyms: ["rate card"] }] },
};

const COPY_WITHOUT_PROBLEMS = {
  strings: [
    { text: "Price lists", role: "heading" },
    { text: "Add price list", role: "button" },
    { text: "Search price lists", role: "placeholder" },
  ],
};

const DESIGN_WITH_FLAGS = [
  'import { useState } from "react";',
  "export function Card() {",
  "  return (",
  '    <div className="p-2 transition-all hover:bg-red-500" style={{ transition: "all 150ms ease-in", color: "#ff0000" }}>',
  '      <s-button onClick={() => {}}>Save</s-button>',
  "    </div>",
  "  );",
  "}",
].join("\n");

const DESIGN_CSS_WITH_FLAGS = [
  ".card { transition: all 300ms ease-in; backdrop-filter: blur(4px); color: #123456; }",
  ".card:hover { transform: scale(0); }",
].join("\n");

const DESIGN_CSS_WITHOUT_FLAGS = ".card { color: var(--es-text); transition: opacity 150ms ease-out; }";

// The inputs the admin answers are pinned for. Every tool that takes a surface appears with no surface,
// because that is how every client called it before the surface parameter existed.
export const ADMIN_ANSWER_CASES: AdminAnswerCase[] = [
  { name: "start-here", tool: "start_here", args: {} },
  ...RULE_TOPICS.map((topic) => ({ name: `get-rules-${topic.replace(" ", "-")}`, tool: "get_rules", args: { topic } })),
  { name: "get-rules-checklists", tool: "get_rules", args: { topic: "checklists" } },
  { name: "list-templates", tool: "list_templates", args: {} },
  ...ADMIN_TEMPLATES.map((name) => ({ name: `get-template-${name}`, tool: "get_template", args: { name } })),
  { name: "check-copy-with-problems", tool: "check_copy", args: COPY_WITH_PROBLEMS },
  { name: "check-copy-without-problems", tool: "check_copy", args: COPY_WITHOUT_PROBLEMS },
  { name: "check-design-tsx-with-flags", tool: "check_design", args: { code: DESIGN_WITH_FLAGS, language: "tsx" } },
  { name: "check-design-css-with-flags", tool: "check_design", args: { code: DESIGN_CSS_WITH_FLAGS, language: "css" } },
  { name: "check-design-css-without-flags", tool: "check_design", args: { code: DESIGN_CSS_WITHOUT_FLAGS, language: "css" } },
];
