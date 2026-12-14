import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ELEMENTS_FOLDER = path.join(process.cwd(), "app/gallery/_pos/elements");
const HOST_RULE = /:host(?:\([^)]*\))?\s*\{([^}]*)\}/g;
const RESET_DECLARATION = /^(?:margin|padding)(?:-[a-z]+)*\s*:|^border(?:-(?:block|inline|top|right|bottom|left)(?:-[a-z]+)*)?\s*:/;

function findOverriddenDeclarations(source: string): string[] {
  return [...source.matchAll(HOST_RULE)]
    .flatMap(([, declarations]) => declarations.split(";").map((declaration) => declaration.trim()))
    .filter((declaration) => RESET_DECLARATION.test(declaration) && !declaration.endsWith("!important"));
}

describe("the spacing and borders an element sets on its host", () => {
  it.each(readdirSync(ELEMENTS_FOLDER).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts")))(
    "%s marks them important, so the page's CSS reset cannot remove them",
    (file) => {
      expect(findOverriddenDeclarations(readFileSync(path.join(ELEMENTS_FOLDER, file), "utf8"))).toEqual([]);
    },
  );

  it("finds a declaration that the reset would win over", () => {
    expect(findOverriddenDeclarations(":host { display: flex; padding-inline: var(--pos-space-base); }")).toEqual(["padding-inline: var(--pos-space-base)"]);
  });
});
