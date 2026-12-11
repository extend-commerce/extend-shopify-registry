import { describe, expect, it } from "vitest";

import { checkDesignText } from "./check-design-text";

const CODE = '<div style={{ transition: "all 150ms ease-out" }} />';

describe("checkDesignText", () => {
  it("reports the flags for admin, with or without the surface", () => {
    expect(checkDesignText({ code: CODE, language: "tsx", surface: "admin" })).toBe(
      checkDesignText({ code: CODE, language: "tsx" }),
    );
    expect(checkDesignText({ code: CODE, language: "tsx" })).toContain("DES-04");
  });

  it("says there are no design checks for POS yet, and does not run the admin ones", () => {
    const text = checkDesignText({ code: CODE, language: "tsx", surface: "pos" });

    expect(text).toContain("No design checks for the pos surface yet.");
    expect(text).not.toContain("DES-04");
  });
});
