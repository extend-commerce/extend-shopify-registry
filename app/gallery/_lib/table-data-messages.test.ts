import { describe, expect, it } from "vitest";

import {
  createPreviewReadyMessage,
  createTableDataMessage,
  isPreviewReadyMessage,
  readTableDataMessage,
} from "./table-data-messages";

const dataset = {
  config: {
    resource: { singular: "order", plural: "orders" },
    columns: [{ key: "name", label: "Name", format: "text" as const }],
    searchKeys: ["name"],
    filters: [],
    sorts: [],
    defaultSortId: "",
  },
  rows: [{ name: "Ada" }],
};

describe("table data messages", () => {
  it("round-trips a dataset", () => {
    expect(readTableDataMessage(createTableDataMessage(dataset))).toEqual(dataset);
  });

  it.each([null, "text", { type: "table-data" }, { source: "other", type: "table-data", dataset }])(
    "ignores %j",
    (message) => {
      expect(readTableDataMessage(message)).toBeNull();
    },
  );

  it("ignores a dataset with a column format it does not know", () => {
    const message = createTableDataMessage({
      ...dataset,
      config: { ...dataset.config, columns: [{ key: "a", label: "A", format: "weird" as "text" }] },
    });

    expect(readTableDataMessage(message)).toBeNull();
  });

  it("recognises the ready message and nothing else", () => {
    expect(isPreviewReadyMessage(createPreviewReadyMessage())).toBe(true);
    expect(isPreviewReadyMessage(createTableDataMessage(dataset))).toBe(false);
  });
});
