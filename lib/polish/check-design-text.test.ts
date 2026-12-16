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
});
