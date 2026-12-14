import type { FetchStandInSettings, GraphqlFixture } from "../apis/fetch-stand-in";
import type { CartCallSettings, PosDevice, StandInSettings, TranslationTree } from "../apis/stand-in-settings";

/** One target file of a template. `module` is the file name without its extension in `src/`, which the build script bundles. */
export interface PosScenarioTarget {
  target: string;
  module: string;
}

/** What a gallery state changes. Everything is plain data, so a server page can pass it to the client host. */
export interface PosScenarioStateOverrides {
  connectivity?: StandInSettings["connectivity"];
  cart?: StandInSettings["cart"];
  /** Slows or fails the cart's working methods, for a state that shows a button loading or a failed call. */
  cartCalls?: CartCallSettings;
  /** Replaces the locale file's strings, for a state that shows the longest translation a merchant could ship. */
  translations?: TranslationTree;
  /** Opens the template's modal as the page loads, as if staff had tapped the tile. The host reads it, not the stand-ins. */
  isModalOpen?: boolean;
  fetch?: Pick<FetchStandInSettings, "delayMs" | "failureMessage">;
  /** Answers that replace the scenario's own for these GraphQL operation names, for a state where one call fails or is slow. */
  graphql?: Readonly<Record<string, GraphqlFixture>>;
}

export interface PosScenarioState {
  key: string;
  label: string;
  overrides: PosScenarioStateOverrides;
}

/**
 * A template's preview: which target files to run, the data its stand-ins start from, and the gallery states.
 * The first target is the entry. A modal target after it opens when the entry calls `shopify.action.presentModal()`.
 */
export interface PosScenario {
  name: string;
  targets: readonly PosScenarioTarget[];
  base: Omit<StandInSettings, "device">;
  graphql: Readonly<Record<string, GraphqlFixture>>;
  states: readonly PosScenarioState[];
}

export interface ResolvedScenarioRun {
  standIn: StandInSettings;
  fetch: FetchStandInSettings;
}

export function findScenarioState(scenario: PosScenario, stateKey: string | undefined): PosScenarioState {
  const state = scenario.states.find((candidate) => candidate.key === stateKey) ?? scenario.states[0];
  if (!state) throw new Error(`The scenario ${scenario.name} has no states.`);
  return state;
}

/** Lays the chosen state's overrides over the scenario's base settings. A cart or translations override replaces the base one whole. */
export function resolveScenarioRun(scenario: PosScenario, stateKey: string | undefined, device: PosDevice): ResolvedScenarioRun {
  const { overrides } = findScenarioState(scenario, stateKey);
  const connectivity = overrides.connectivity ?? scenario.base.connectivity;
  return {
    standIn: {
      ...scenario.base,
      device,
      connectivity,
      cart: overrides.cart ?? scenario.base.cart,
      cartCalls: overrides.cartCalls,
      translations: overrides.translations ?? scenario.base.translations,
    },
    fetch: { graphql: { ...scenario.graphql, ...overrides.graphql }, isOffline: connectivity === "Disconnected", ...overrides.fetch },
  };
}

/** A query parameter that appears twice reads as its first value. */
export function firstSearchValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
