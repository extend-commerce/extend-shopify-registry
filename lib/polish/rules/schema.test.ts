import { describe, expect, it } from "vitest";

import { getTopicTitle, RULE_ID_PATTERN } from "./schema";

describe("RULE_ID_PATTERN", () => {
  it.each(["GRM-02", "TAB-10"])("accepts %s", (id) => {
    expect(RULE_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["GRM-2", "grm-02", "GRM-02x", "XGRM-02", "BANNED-WORD", "POS-TGT-01"])("rejects %s", (id) => {
    expect(RULE_ID_PATTERN.test(id)).toBe(false);
  });
});

describe("getTopicTitle", () => {
  it("capitalises the topic", () => {
    expect(getTopicTitle("empty states")).toBe("Empty states rules");
  });
});
