import { z } from "zod";

import { DIRECT_API_URL } from "./stand-in-settings";

/** One Direct API answer: the JSON body a GraphQL server sends back, and an optional wait before this one operation answers. */
export type GraphqlFixture = ({ data: unknown } | { errors: { message: string }[] }) & { delayMs?: number };

/** One Direct API call as a server sees it: the operation's name and the variables of the request. */
export interface GraphqlRequest {
  operationName: string;
  variables: unknown;
}

/** Answers the calls a fixture table cannot, such as the page after a cursor. It returns undefined for an operation it does not know. */
export type GraphqlServer = (request: GraphqlRequest) => GraphqlFixture | undefined;

export interface FetchStandInSettings {
  /** Answers by GraphQL operation name. They win over `server`, so a gallery state can replace one operation's answer. */
  graphql: Readonly<Record<string, GraphqlFixture>>;
  /** Answers the operations `graphql` does not hold, from the request's variables. */
  server?: GraphqlServer;
  /** Wait before every answer, in milliseconds. */
  delayMs?: number;
  /** Answer every request with a server error that carries this message. */
  failureMessage?: string;
  /** Reject every request the way a fetch does with no connection. */
  isOffline?: boolean;
  /** The URLs that count as the GraphQL API. Unset, only the POS Direct API URL does. */
  endpoint?: GraphqlEndpoint;
}

/** Which URLs a preview treats as GraphQL, and how an error names them when a request goes elsewhere. */
export interface GraphqlEndpoint {
  pattern: RegExp;
  description: string;
}

export type FetchStandIn = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const DIRECT_API_ENDPOINT: GraphqlEndpoint = { pattern: /^shopify:admin\/api\/(?:\d{4}-\d{2}\/)?graphql\.json$/, description: DIRECT_API_URL };
const OPERATION_NAME_PATTERN = /\b(?:query|mutation)\s+([A-Za-z_]\w*)/;
const SERVER_ERROR_STATUS = 500;

const requestBodySchema = z.object({ query: z.string(), variables: z.unknown().optional() });

export function readUrl(input: string | URL | Request): string {
  if (typeof input === "string") return input;
  return input instanceof URL ? input.href : input.url;
}

async function readBodyText(input: string | URL | Request, init: RequestInit | undefined): Promise<string> {
  if (typeof init?.body === "string") return init.body;
  if (input instanceof Request) return input.text();
  throw new Error("The preview reads a Direct API request body only when it is a JSON string.");
}

/** Returns null for an anonymous operation, which the preview cannot match to a fixture. */
export function readOperationName(query: string): string | null {
  return OPERATION_NAME_PATTERN.exec(query)?.[1] ?? null;
}

export function createJsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function waitFor(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

/**
 * The `fetch` of a preview. It answers the Direct API URL (`shopify:admin/api/graphql.json`) from fixtures by
 * GraphQL operation name. An unknown operation and every other URL reject, so a template never reaches a real network.
 */
export function createFetchStandIn(settings: FetchStandInSettings): FetchStandIn {
  return async (input, init) => {
    const url = readUrl(input);
    const endpoint = settings.endpoint ?? DIRECT_API_ENDPOINT;
    if (!endpoint.pattern.test(url)) {
      throw new Error(`The preview has no network. It answers only ${endpoint.description}, not ${url}.`);
    }
    if (settings.isOffline) throw new TypeError("Failed to fetch: the preview is set to offline.");
    if (settings.delayMs) await waitFor(settings.delayMs);
    if (settings.failureMessage !== undefined) return createJsonResponse({ errors: [{ message: settings.failureMessage }] }, SERVER_ERROR_STATUS);

    const body = requestBodySchema.parse(JSON.parse(await readBodyText(input, init)));
    const operationName = readOperationName(body.query);
    if (operationName === null) throw new Error("The preview matches fixtures by operation name, so name the operation: query LoyaltyPoints { ... }.");
    const fixture = settings.graphql[operationName] ?? settings.server?.({ operationName, variables: body.variables });
    if (!fixture) throw new Error(`The preview has no fixture for the GraphQL operation "${operationName}". Add it to the scenario.`);
    const { delayMs, ...answer } = fixture;
    if (delayMs) await waitFor(delayMs);
    return createJsonResponse(answer, 200);
  };
}
