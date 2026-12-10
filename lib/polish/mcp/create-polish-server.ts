import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { GET_RULES_TOPICS, getRules } from "../get-rules";
import { getListTemplatesText, getTemplateText } from "../get-template";
import { TEMPLATE_SURFACES } from "../templates/catalogue";
import { renderStartHere } from "../start-here";

function textResult(text: string): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text", text }] };
}

export function createPolishServer({ galleryOrigin }: { galleryOrigin: string }): McpServer {
  const server = new McpServer({ name: "polish", version: "0.1.0" });

  server.registerTool(
    "start_here",
    {
      title: "Start here",
      description:
        "Call this first for any Shopify admin UI or copy. Returns the workflow, the component order and which MCP does what.",
    },
    () => textResult(renderStartHere()),
  );

  server.registerTool(
    "list_templates",
    {
      title: "List templates",
      description:
        "List the page templates, each with when to use it and its gallery link. Pick one, then call get_template.",
      inputSchema: { surface: z.enum(TEMPLATE_SURFACES).optional() },
    },
    ({ surface }) => textResult(getListTemplatesText(galleryOrigin, surface)),
  );

  server.registerTool(
    "get_template",
    {
      title: "Get template",
      description:
        "Get a template's code, notes, sample copy, the registry components it needs and the IDs of the rules it follows. Adapt it instead of inventing a page.",
      inputSchema: { name: z.string().describe("A template name from list_templates") },
    },
    ({ name }) => textResult(getTemplateText(name, galleryOrigin)),
  );

  server.registerTool(
    "get_rules",
    {
      title: "Get rules",
      description:
        "Get design and copy rules as markdown, each with its ID, check type, reason and source. Pass a topic, or \"checklists\" for the copy and design questions to answer before handing work back.",
      inputSchema: { topic: z.enum(GET_RULES_TOPICS) },
    },
    ({ topic }) => textResult(getRules(topic)),
  );

  return server;
}
