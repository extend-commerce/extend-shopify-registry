import type { PosScenario } from "./pos-scenario";

/**
 * Finds the scenario of a POS preview by template name. The throwaway test extension answers outside a production
 * build only, so it never shows on the live site.
 */
export async function findPosScenario(name: string): Promise<PosScenario | null> {
  if (process.env.NODE_ENV !== "production") {
    const { POS_FIXTURE_NAME, POS_FIXTURE_SCENARIO } = await import("@/tests/fixtures/pos-extension/scenario");
    if (name === POS_FIXTURE_NAME) return POS_FIXTURE_SCENARIO;
  }
  return null;
}
