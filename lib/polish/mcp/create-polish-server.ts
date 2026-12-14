import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { DESIGN_LANGUAGES } from "../check-design/check-design";
import { checkCopy } from "../check-copy";
import { checkDesignText } from "../check-design-text";
import { columnOverrideSchema } from "../fill-table/apply-column-overrides";
import { fillTable, resourceSchema } from "../fill-table/fill-table";
import { MAXIMUM_SAMPLE_ROWS } from "../fill-table/read-sample-rows";
import { appWordListSchema } from "../copy-check/app-word-list";
import { COPY_ROLES } from "../copy-check/types";
import { GET_RULES_TOPICS, getRules } from "../get-rules";
import { getListTemplatesText, getTemplateText } from "../get-template";
import { OTHER_SURFACES_SECTION, renderStartHere } from "../start-here";
import { answerForSurface, surfaceInputSchema } from "../surface";

const MAXIMUM_STRING_LENGTH = 2000;
const MAXIMUM_STRING_COUNT = 1000;
const MAXIMUM_TARGET_LENGTH = 200;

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
        "Call this first for a Shopify admin page or a POS, checkout or customer account extension. Pass surface. Returns the workflow, the component order and which MCP does what.",
      inputSchema: { surface: surfaceInputSchema },
    },
    ({ surface }) =>
      textResult(
        answerForSurface(surface, renderStartHere, { omittedSurfaceSection: OTHER_SURFACES_SECTION }),
      ),
  );

  server.registerTool(
    "list_templates",
    {
      title: "List templates",
      description:
        "List the page templates, each with when to use it and its gallery link. Pick one, then call get_template.",
      inputSchema: { surface: surfaceInputSchema },
    },
    ({ surface }) =>
      textResult(answerForSurface(surface, (resolvedSurface) => getListTemplatesText(galleryOrigin, resolvedSurface))),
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
      inputSchema: { topic: z.enum(GET_RULES_TOPICS), surface: surfaceInputSchema },
    },
    ({ topic, surface }) => textResult(answerForSurface(surface, (resolvedSurface) => getRules(topic, resolvedSurface))),
  );

  server.registerTool(
    "check_design",
    {
      title: "Check design",
      description:
        "Check JSX, TSX or CSS text against the design lint rules. Returns each flag with rule ID, line, column, message and fix hint. Fix every flag, or justify it in the PR. Flags transition all, ease-in, scale(0) entrances, backdrop-filter, raw colours, ungated hover, page-load animation and durations outside 100 to 250 ms. Reads CSS, Tailwind v4 classes, style objects and CSS-in-JS text. Does not follow imports, variables or motion libraries. With surface \"pos\" it checks POS UI extension code instead: components the target does not allow, a second tile or menu item button, the old React style, a modal with no heading, secrets in code and more. Pass target, the extension target of the file such as pos.home.tile.render, or the checks that need it are skipped. It reads JSX tags, not a full parse, so it does not follow imports, variables, spread props or components defined in other files. With surface \"checkout\" or \"customer-account\" Polish has no design checks yet: the answer says so and points to the Shopify Dev MCP's validate.",
      inputSchema: {
        code: z.string().min(1).max(500_000),
        language: z.enum(DESIGN_LANGUAGES).optional(),
        surface: surfaceInputSchema,
        target: z
          .string()
          .max(MAXIMUM_TARGET_LENGTH)
          .optional()
          .describe(
            "The extension target of the file, for example pos.home.tile.render. Polish uses it for surface pos. For checkout and customer-account there are no design checks yet.",
          ),
      },
    },
    ({ code, language, surface, target }) =>
      textResult(
        answerForSurface(surface, (resolvedSurface) => checkDesignText({ code, language, surface: resolvedSurface, target })),
      ),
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
        surface: surfaceInputSchema,
      },
    },
    ({ strings, appWordList, surface }) =>
      textResult(answerForSurface(surface, (resolvedSurface) => checkCopy({ strings, appWordList, surface: resolvedSurface }))),
  );

  server.registerTool(
    "fill_table",
    {
      title: "Fill table",
      description: `Get the whole list page for your app's own data. Send the template name (only list-page for now) and sample rows from your app: a JSON array of objects, at most ${MAXIMUM_SAMPLE_ROWS}. Returns every file the page needs, with a config written from the rows, and the inferred columns, filters and sorts. Nested fields flatten one level (customer.name) and lists show as a count. Dates read Dec 11, 2024. Money is an object with amount and currencyCode, or an amount field with a sibling currency field, and shows the code after the amount. Status-like fields become badges and status filters. Currency codes become a currency filter. Text columns are searched. Numbers and money align right. Long text truncates. Empty values read Not set. Pass resource with the singular and plural name (order, orders) for the heading, actions, search and empty states. Without it the page says item and items. Pass columns with a key and a new label, format or isHidden to change a column. Bulk actions stay yours.`,
      inputSchema: {
        template: z.string().describe("A template name from list_templates"),
        rows: z.array(z.unknown()).describe("Sample rows from your app, as they come from its API"),
        resource: resourceSchema.optional(),
        columns: z.array(columnOverrideSchema).optional(),
      },
    },
    ({ template, rows, resource, columns }) => textResult(fillTable({ template, rows, resource, columns }, galleryOrigin)),
  );

  return server;
}
