import { describe, expect, it } from "vitest";

import { answerForSurface, OMITTED_SURFACE_FOOTER, resolveSurface, surfaceInputSchema } from "./surface";

const BODY = "# Body\n\nSome text.\n";

describe("resolveSurface", () => {
  it("answers for admin when no surface is given", () => {
    expect(resolveSurface(undefined)).toBe("admin");
  });

  it("reads the old name admin app page as admin", () => {
    expect(resolveSurface("admin app page")).toBe("admin");
  });

  it("keeps pos, checkout and customer account", () => {
    expect(resolveSurface("pos")).toBe("pos");
    expect(resolveSurface("checkout")).toBe("checkout");
    expect(resolveSurface("customer-account")).toBe("customer-account");
  });
});

describe("surfaceInputSchema", () => {
  it("lists every surface and the old admin name when the value is wrong", () => {
    const parsed = surfaceInputSchema.safeParse("storefront");

    expect(parsed.success).toBe(false);
    expect(JSON.stringify(parsed.error?.issues)).toMatch(/admin.*pos.*checkout.*customer-account.*admin app page/);
  });
});

describe("answerForSurface", () => {
  it("returns the body untouched for admin", () => {
    expect(answerForSurface("admin", () => BODY)).toBe(BODY);
  });

  it("returns the body untouched for the old name admin app page", () => {
    expect(answerForSurface("admin app page", () => BODY)).toBe(BODY);
  });

  it("starts a POS answer with the Surface line and a blank line", () => {
    expect(answerForSurface("pos", () => BODY)).toBe(`Surface: pos\n\n${BODY}`);
  });

  it("ends an answer with no surface with the footer after a blank line", () => {
    expect(answerForSurface(undefined, () => BODY)).toBe(`${BODY}\n${OMITTED_SURFACE_FOOTER}\n`);
  });

  it("puts the other surfaces section before the footer when no surface is given", () => {
    const answer = answerForSurface(undefined, () => BODY, { omittedSurfaceSection: "\n## Other surfaces\n\nPOS.\n" });

    expect(answer).toBe(`${BODY}\n## Other surfaces\n\nPOS.\n\n${OMITTED_SURFACE_FOOTER}\n`);
  });

  it("leaves the other surfaces section out when a surface is given", () => {
    expect(answerForSurface("admin", () => BODY, { omittedSurfaceSection: "\n## Other surfaces\n\nPOS.\n" })).toBe(BODY);
  });

  it("builds the body for the resolved surface", () => {
    expect(answerForSurface("admin app page", (surface) => `${surface}\n`)).toBe("admin\n");
  });
});
