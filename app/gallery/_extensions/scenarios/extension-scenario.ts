import type { GraphqlFixture } from "../../_pos/apis/fetch-stand-in";
import type { AppServerAnswer, ExtensionFetchSettings } from "../apis/extension-fetch-stand-in";
import type { ExtensionStandInSettings } from "../apis/extension-stand-in-settings";

/** One target file of a template. `module` is the file name without its extension in `src/`, which the build script bundles. */
export interface ExtensionScenarioTarget {
  target: string;
  module: string;
}

/** What a gallery state changes. Everything is plain data, so a server page can pass it to the client host. */
export interface ExtensionStateOverrides {
  /** Members of the stand-in's settings to replace whole, such as `instructions`, `lines` or `changes`. */
  standIn?: Partial<Omit<ExtensionStandInSettings, "kind">>;
  /** Slows or fails every answer, or drops the connection. */
  fetch?: Pick<ExtensionFetchSettings, "delayMs" | "failureMessage" | "isOffline">;
  /** Answers that replace the scenario's own for these GraphQL operation names. */
  graphql?: Readonly<Record<string, GraphqlFixture>>;
  /** Answers that replace the scenario's own for these app server routes. */
  appServer?: Readonly<Record<string, AppServerAnswer>>;
  /** Opens an order action's modal as the page loads, as if the customer had pressed its button. */
  isModalOpen?: boolean;
}

export interface ExtensionScenarioState {
  key: string;
  label: string;
  overrides: ExtensionStateOverrides;
}

/**
 * A template's preview: which target files to run, the data its stand-ins start from, and the gallery states.
 * The first target is the entry. An order action's modal target after it opens when the customer presses the button.
 */
export interface ExtensionScenario {
  name: string;
  targets: readonly ExtensionScenarioTarget[];
  base: ExtensionStandInSettings;
  /** Answers the Storefront API and Customer Account API calls by operation name. */
  graphql: Readonly<Record<string, GraphqlFixture>>;
  /** Answers the app server by "METHOD URL". */
  appServer: Readonly<Record<string, AppServerAnswer>>;
  states: readonly ExtensionScenarioState[];
}

export interface ResolvedExtensionRun {
  standIn: ExtensionStandInSettings;
  fetch: ExtensionFetchSettings;
}

export function findExtensionState(scenario: ExtensionScenario, stateKey: string | undefined): ExtensionScenarioState {
  const state = scenario.states.find((candidate) => candidate.key === stateKey) ?? scenario.states[0];
  if (!state) throw new Error(`The scenario ${scenario.name} has no states.`);
  return state;
}

/** Lays the chosen state's overrides over the scenario's base settings. A member the state names replaces the base one whole. */
export function resolveExtensionRun(scenario: ExtensionScenario, stateKey: string | undefined): ResolvedExtensionRun {
  const { overrides } = findExtensionState(scenario, stateKey);
  const standIn: ExtensionStandInSettings = { ...scenario.base, ...overrides.standIn };
  return {
    standIn,
    fetch: {
      graphql: { ...scenario.graphql, ...overrides.graphql },
      appServer: { ...scenario.appServer, ...overrides.appServer },
      capabilities: standIn.capabilities,
      ...overrides.fetch,
    },
  };
}
