import { describe, expect, it } from "vitest";

import { describeJsonError, MAXIMUM_SAMPLE_ROWS, readSampleRows, readSampleRowsFromText } from "./read-sample-rows";

describe("readSampleRows", () => {
  it("accepts a list of objects", () => {
    expect(readSampleRows([{ a: 1 }, { a: 2 }])).toEqual({ outcome: "rows", rows: [{ a: 1 }, { a: 2 }] });
  });

  it("accepts exactly 1,000 rows", () => {
    const rows = Array.from({ length: MAXIMUM_SAMPLE_ROWS }, (_, index) => ({ index }));

    expect(readSampleRows(rows).outcome).toBe("rows");
  });

  it("rejects 1,001 rows and says how many were sent and what the limit is", () => {
    const rows = Array.from({ length: MAXIMUM_SAMPLE_ROWS + 1 }, (_, index) => ({ index }));

    expect(readSampleRows(rows)).toEqual({
      outcome: "invalid",
      message: "The list has 1,001 rows. The most Polish reads is 1,000. Send the first 1,000, or a smaller sample.",
    });
  });

  it("rejects an empty list", () => {
    expect(readSampleRows([])).toEqual({ outcome: "invalid", message: "The list is empty. Add at least one row." });
  });

  it("tells the sender to wrap a single object in brackets", () => {
    expect(readSampleRows({ a: 1 })).toMatchObject({ outcome: "invalid", message: expect.stringContaining("Wrap it in square brackets") });
  });

  it.each([42, "text", null])("rejects %j as not a list", (value) => {
    expect(readSampleRows(value)).toMatchObject({ outcome: "invalid", message: expect.stringContaining("not a list of objects") });
  });

  it("names the first row that is not an object", () => {
    expect(readSampleRows([{ a: 1 }, { a: 2 }, "oops"])).toMatchObject({
      outcome: "invalid",
      message: expect.stringContaining("Row 3 is not an object"),
    });
  });

  it("rejects a row that is a list", () => {
    expect(readSampleRows([[1, 2]])).toMatchObject({ outcome: "invalid", message: expect.stringContaining("Row 1") });
  });
});

describe("readSampleRowsFromText", () => {
  it("parses JSON text into rows", () => {
    expect(readSampleRowsFromText('[{"a": 1}]')).toEqual({ outcome: "rows", rows: [{ a: 1 }] });
  });

  it("calls empty and whitespace-only text blank, not an error", () => {
    expect(readSampleRowsFromText("")).toEqual({ outcome: "blank" });
    expect(readSampleRowsFromText("  \n ")).toEqual({ outcome: "blank" });
  });

  it("explains broken JSON in plain words, without engine jargon", () => {
    const result = readSampleRowsFromText('[{"a": 1,}]');

    expect(result).toMatchObject({ outcome: "invalid", message: expect.stringMatching(/^That is not valid JSON\. Check /) });
    expect(JSON.stringify(result)).not.toMatch(/token|position/i);
  });

  it("passes the list checks on to valid JSON that is not a list", () => {
    expect(readSampleRowsFromText('{"a": 1}')).toMatchObject({ outcome: "invalid", message: expect.stringContaining("Wrap it") });
  });
});

describe("describeJsonError", () => {
  const text = '[\n  {"a": 1},\n  {"a": }\n]';

  it("uses the line and column the engine reports", () => {
    expect(describeJsonError(text, "Unexpected token } in JSON (line 3 column 9)")).toBe(
      "That is not valid JSON. Check near line 3, column 9.",
    );
  });

  it("works out the line and column from a position", () => {
    const position = text.indexOf("}\n]");

    expect(describeJsonError(text, `Unexpected token at position ${position}`)).toBe(
      "That is not valid JSON. Check near line 3, column 9.",
    );
  });

  it("falls back to a general hint when the engine gives no place", () => {
    expect(describeJsonError(text, "Unexpected token")).toBe(
      "That is not valid JSON. Check for a missing comma, quote or bracket.",
    );
  });
});
