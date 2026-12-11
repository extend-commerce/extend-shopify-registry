import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";

const toolResultSchema = z.object({
  content: z.array(z.object({ type: z.literal("text"), text: z.string() })).min(1),
  isError: z.boolean().optional(),
});

export type ToolAnswer = { isError: boolean; text: string };

export type PolishClient = {
  callTool: (name: string, args?: Record<string, unknown>) => Promise<ToolAnswer>;
  listToolNames: () => Promise<string[]>;
  close: () => Promise<void>;
};

export async function connectPolishClient(mcpUrl: string): Promise<PolishClient> {
  const client = new Client({ name: "polish-test-client", version: "0.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(mcpUrl)));
  return {
    callTool: async (name, args = {}) => {
      const result = toolResultSchema.parse(await client.callTool({ name, arguments: args }));
      return { isError: result.isError === true, text: result.content[0].text };
    },
    listToolNames: async () => (await client.listTools()).tools.map((tool) => tool.name),
    close: () => client.close(),
  };
}
