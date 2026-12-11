import { describe, expect, it } from "vitest";

import { createPositionFinder } from "./source-position";

describe("createPositionFinder", () => {
  it("returns 1-based lines and columns", () => {
    const locate = createPositionFinder("ab\ncd\n\nef");

    expect(locate(0)).toEqual({ line: 1, column: 1 });
    expect(locate(1)).toEqual({ line: 1, column: 2 });
    expect(locate(3)).toEqual({ line: 2, column: 1 });
    expect(locate(6)).toEqual({ line: 3, column: 1 });
    expect(locate(8)).toEqual({ line: 4, column: 2 });
  });
});
