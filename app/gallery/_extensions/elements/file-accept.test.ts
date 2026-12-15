import { describe, expect, it } from "vitest";

import { isFileAccepted, writeFakePath } from "./file-accept";

const PDF = { name: "Invoice.PDF", type: "application/pdf" };
const PHOTO = { name: "front.png", type: "image/png" };

describe("which files a drop zone accepts", () => {
  it("accepts everything when the list is empty", () => {
    expect(isFileAccepted(PDF, "")).toBe(true);
  });

  it("matches an extension without regard to case", () => {
    expect(isFileAccepted(PDF, ".pdf, .doc")).toBe(true);
    expect(isFileAccepted(PHOTO, ".pdf, .doc")).toBe(false);
  });

  it("matches an exact type and a type family", () => {
    expect(isFileAccepted(PDF, "application/pdf")).toBe(true);
    expect(isFileAccepted(PHOTO, "image/*")).toBe(true);
    expect(isFileAccepted(PDF, "image/*")).toBe(false);
  });
});

describe("the value of a drop zone", () => {
  it("is the first file's name behind a fake path, and empty for no files", () => {
    expect(writeFakePath([PHOTO, PDF])).toBe("C:\\fakepath\\front.png");
    expect(writeFakePath([])).toBe("");
  });
});
