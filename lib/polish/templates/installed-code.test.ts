import { describe, expect, it } from "vitest";

import { toInstalledImports } from "./installed-code";

describe("toInstalledImports", () => {
  it("points registry hook imports at the app's hooks folder, as shadcn add does", () => {
    const code = 'import { useWcEvent } from "@/registry/extend-shopify/hooks/use-wc";';

    expect(toInstalledImports(code)).toBe('import { useWcEvent } from "@/hooks/use-wc";');
  });

  it("points registry ui imports at the app's ui folder", () => {
    const code = 'import { Combobox } from "@/registry/extend-shopify/ui/combobox";';

    expect(toInstalledImports(code)).toBe('import { Combobox } from "@/components/ui/combobox";');
  });

  it("leaves relative imports alone", () => {
    const code = 'import { formatDate } from "./price-list";';

    expect(toInstalledImports(code)).toBe(code);
  });
});
