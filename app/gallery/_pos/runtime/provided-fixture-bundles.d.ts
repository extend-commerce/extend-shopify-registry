import "vitest";

// Vitest's documented way to type values passed from globalSetup with provide().
declare module "vitest" {
  export interface ProvidedContext {
    posFixtureBundleUrl: string;
  }
}
