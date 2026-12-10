import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { checkDesign, DESIGN_LANGUAGES } from "../check-design/check-design";
import { renderDesignFlags } from "../check-design/render-design-flags";
import { GET_RULES_TOPICS, getRules } from "../get-rules";
import { renderStartHere } from "../start-here";

function textResult(text: string): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text", text }] };
}

export function createPolishServer(): McpServer {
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
    "get_rules",
    {
      title: "Get rules",
      description:
        "Get design and copy rules as markdown, each with its ID, check type, reason and source. Pass a topic, or \"checklists\" for the copy and design questions to answer before handing work back.",
      inputSchema: { topic: z.enum(GET_RULES_TOPICS) },
    },
    ({ topic }) => textResult(getRules(topic)),
  );

  server.registerTool(
    "check_design",
    {
      title: "Check design",
      description:
        "Check JSX, TSX or CSS text against the design lint rules. Returns each flag with rule ID, line, column, message and fix hint. Fix every flag, or justify it in the PR. Flags transition all, ease-in, scale(0) entrances, backdrop-filter, raw colours, ungated hover, page-load animation and durations outside 100 to 250 ms. Reads CSS, Tailwind v4 classes, style objects and CSS-in-JS text. Does not follow imports, variables or motion libraries.",
      inputSchema: {
        code: z.string().min(1).max(500_000),
        language: z.enum(DESIGN_LANGUAGES).optional(),
      },
    },
    ({ code, language }) => textResult(renderDesignFlags(checkDesign({ code, language }))),
  );

  return server;
}
