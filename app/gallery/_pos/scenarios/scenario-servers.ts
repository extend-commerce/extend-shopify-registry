import type { GraphqlServer } from "../apis/fetch-stand-in";
import type { StandInSettings } from "../apis/stand-in-settings";
import { createListSelectServer, lookupInventedVariant, type ListSelectServerOptions } from "./pos-list-select-server";

/**
 * A shop that answers a scenario's Direct API calls from its own model, for a template whose data a fixture table
 * cannot hold: pages after a cursor, a search, a thousand rows. It is named in the scenario as plain data.
 */
export interface ScenarioServerConfig {
  name: "pos-list-select";
  options: ListSelectServerOptions;
}

export interface ScenarioServer {
  graphql: GraphqlServer;
  lookupVariant: NonNullable<StandInSettings["lookupVariant"]>;
}

/** A new server for every run, so a failure that a state asks for once does not carry into the next run. */
export function createScenarioServer(config: ScenarioServerConfig, overrides: ListSelectServerOptions = {}): ScenarioServer {
  return { graphql: createListSelectServer({ ...config.options, ...overrides }), lookupVariant: lookupInventedVariant };
}
