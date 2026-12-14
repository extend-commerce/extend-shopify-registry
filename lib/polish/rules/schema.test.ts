import { describe, expect, it } from "vitest";

import { getTopicTitle, RULE_ID_PATTERN } from "./schema";

describe("RULE_ID_PATTERN", () => {
  it.each(["GRM-02", "TAB-10", "POS-TGT-01", "POS-CPY-11", "EXT-TGT-01", "EXT-BLK-02", "CAC-PAG-01"])("accepts %s", (id) => {
    expect(RULE_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["GRM-2", "grm-02", "POS-TG-01", "POS-GRM-1", "XPOS-TGT-01", "POS-TGT-01x", "BANNED-WORD", "POS-POS-TGT-01"])(
    "rejects %s",
    (id) => {
      expect(RULE_ID_PATTERN.test(id)).toBe(false);
    },
  );
});

describe("getTopicTitle", () => {
  it("capitalises an admin topic and writes POS in capitals", () => {
    expect(getTopicTitle("empty states")).toBe("Empty states rules");
    expect(getTopicTitle("pos targets")).toBe("POS targets rules");
    expect(getTopicTitle("extension targets")).toBe("Extension targets rules");
    expect(getTopicTitle("extension data")).toBe("Extension data rules");
  });
});
