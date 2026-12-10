import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { checkDesign, DESIGN_LANGUAGES } from "../check-design/check-design";
import { renderDesignFlags } from "../check-design/render-design-flags";
import { checkCopy } from "../check-copy";
import { appWordListSchema } from "../copy-check/app-word-list";
import { COPY_ROLES } from "../copy-check/types";
import { GET_RULES_TOPICS, getRules } from "../get-rules";
import { getListTemplatesText, getTemplateText } from "../get-template";
import { TEMPLATE_SURFACES } from "../templates/catalogue";
import { renderStartHere } from "../start-here";

const MAXIMUM_STRING_LENGTH = 2000;
const MAXIMUM_STRING_COUNT = 1000;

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

  server.registerTool(
    "check_copy",
    {
      title: "Check copy",
      description:
        "Check the UI strings of one screen against Shopify's copy rules, the banned word list and the app word list. Send every string with its role. Use role button for buttons and links. Returns each rule broken, with its ID, a message and a fix hint. Fix every flag, or write the reason in the pull request.",
      inputSchema: {
        strings: z
          .array(
            z.object({
              text: z.string().min(1).max(MAXIMUM_STRING_LENGTH),
              role: z.enum(COPY_ROLES).optional(),
            }),
          )
          .min(1)
          .max(MAXIMUM_STRING_COUNT),
        appWordList: appWordListSchema.optional(),
      },
    },
    ({ strings, appWordList }) => textResult(checkCopy({ strings, appWordList })),
  );

  return server;
}
