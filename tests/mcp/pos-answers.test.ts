import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { GET_RULES_TOPICS } from "../../lib/polish/get-rules";
import { REGISTERED_TEMPLATES } from "../../lib/polish/templates/registered-templates";
import { connectPolishClient, type PolishClient } from "./polish-client";

const FIXTURE_DIRECTORY = fileURLToPath(new URL("../fixtures/pos-answers/", import.meta.url));
const ORIGIN_PLACEHOLDER = "<origin>";

const POS_TEMPLATES = REGISTERED_TEMPLATES.filter((entry) => entry.surface === "pos").map((entry) => entry.name);

type PosAnswerCase = {
  name: string;
  tool: string;
  args: Record<string, unknown>;
};

// The POS answers an agent gets today. A later surface must not change one byte of these.
const POS_ANSWER_CASES: PosAnswerCase[] = [
  { name: "start-here", tool: "start_here", args: { surface: "pos" } },
  { name: "list-templates", tool: "list_templates", args: { surface: "pos" } },
  ...GET_RULES_TOPICS.map((topic) => ({
    name: `get-rules-${topic.replaceAll(" ", "-")}`,
    tool: "get_rules",
    args: { topic, surface: "pos" },
  })),
  ...POS_TEMPLATES.map((name) => ({ name: `get-template-${name}`, tool: "get_template", args: { name } })),
];

let client: PolishClient;

beforeAll(async () => {
  client = await connectPolishClient(inject("mcpUrl"));
});

afterAll(async () => {
  await client.close();
});

describe("the POS answers stay byte for byte what they were before checkout and customer account", () => {
  const origin = new URL(inject("mcpUrl")).origin;

  it.each(POS_ANSWER_CASES)("$tool answers $name as pinned", async ({ name, tool, args }) => {
    const { isError, text } = await client.callTool(tool, args);
    expect(isError).toBe(false);
    const answer = text.replaceAll(origin, ORIGIN_PLACEHOLDER);
    const fixturePath = `${FIXTURE_DIRECTORY}${name}.txt`;

    if (process.env.UPDATE_POS_FIXTURES === "1") {
      mkdirSync(FIXTURE_DIRECTORY, { recursive: true });
      writeFileSync(fixturePath, answer);
    }

    expect(answer).toBe(readFileSync(fixturePath, "utf8"));
  });
});
