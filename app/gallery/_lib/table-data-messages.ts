import { z } from "zod";

import { BADGE_TONES, COLUMN_FORMATS } from "@/registry/extend-shopify/blocks/list-page/table-columns";

// The gallery page hands pasted rows to its preview iframe with postMessage. Nothing goes through a
// server request or an address, so the pasted data never leaves the browser.
const MESSAGE_SOURCE = "polish-gallery";

const configSchema = z.object({
  resource: z.object({ singular: z.string(), plural: z.string() }),
  columns: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      format: z.enum(COLUMN_FORMATS),
      currencyKey: z.string().optional(),
      statusTones: z.record(z.enum(BADGE_TONES)).optional(),
    }),
  ),
  searchKeys: z.array(z.string()),
  filters: z.array(z.object({ key: z.string(), label: z.string(), kind: z.enum(["status", "currency"]) })),
  sorts: z.array(
    z.object({ id: z.string(), label: z.string(), key: z.string(), direction: z.enum(["asc", "desc"]) }),
  ),
  defaultSortId: z.string(),
});

const tableDatasetSchema = z.object({ config: configSchema, rows: z.array(z.record(z.unknown())) });

const tableDataMessageSchema = z.object({
  source: z.literal(MESSAGE_SOURCE),
  type: z.literal("table-data"),
  dataset: tableDatasetSchema,
});

const previewReadyMessageSchema = z.object({ source: z.literal(MESSAGE_SOURCE), type: z.literal("preview-ready") });

export type TableDataset = z.infer<typeof tableDatasetSchema>;

export function createTableDataMessage(dataset: TableDataset): unknown {
  return { source: MESSAGE_SOURCE, type: "table-data", dataset };
}

export function createPreviewReadyMessage(): unknown {
  return { source: MESSAGE_SOURCE, type: "preview-ready" };
}

/** Returns the dataset when the message is a table-data message, and null for anything else. */
export function readTableDataMessage(message: unknown): TableDataset | null {
  const parsed = tableDataMessageSchema.safeParse(message);
  return parsed.success ? parsed.data.dataset : null;
}

export function isPreviewReadyMessage(message: unknown): boolean {
  return previewReadyMessageSchema.safeParse(message).success;
}
