import type { Capability } from "@shopify/ui-extensions/checkout";

import { createFetchStandIn, createJsonResponse, readUrl, waitFor, type FetchStandIn, type FetchStandInSettings, type GraphqlEndpoint } from "../../_pos/apis/fetch-stand-in";

const SERVER_ERROR_STATUS = 500;
const STOREFRONT_PATTERN = /^shopify:(?:\/\/)?storefront\/api\/(?:\d{4}-\d{2}\/)?graphql\.json$/;
const CUSTOMER_ACCOUNT_PATTERN = /^shopify:(?:\/\/)?customer-account\/api\/(?:\d{4}-\d{2}\/)?graphql\.json$/;
const APP_SERVER_PATTERN = /^https?:\/\//;

const GRAPHQL_ENDPOINT: GraphqlEndpoint = {
  pattern: /^shopify:(?:\/\/)?(?:storefront|customer-account)\/api\/(?:\d{4}-\d{2}\/)?graphql\.json$/,
  description: "shopify:storefront/api/<version>/graphql.json, shopify://customer-account/api/<version>/graphql.json and the app server's own URLs",
};

/** One answer of the app's own server: the JSON a request gets back, a wait, or a connection that fails. */
export interface AppServerAnswer {
  status?: number;
  body?: unknown;
  /** Wait before this one answer, in milliseconds. */
  delayMs?: number;
  /** Reject the request the way a fetch does when it cannot connect, with this message. */
  rejectWith?: string;
}

/** A request the app's server got, so a test can check what an extension sent. */
export interface AppServerRequest {
  method: string;
  url: string;
  body: string | undefined;
}

export interface ExtensionFetchSettings {
  /** Answers by GraphQL operation name, for the Storefront API and the Customer Account API. */
  graphql: FetchStandInSettings["graphql"];
  server?: FetchStandInSettings["server"];
  /** The app server's answers, keyed by method and URL, such as "POST https://app.example.com/survey". */
  appServer: Readonly<Record<string, AppServerAnswer>>;
  capabilities: readonly Capability[];
  /** Wait before every answer, in milliseconds. */
  delayMs?: number;
  /** Answer every request with a server error that carries this message. */
  failureMessage?: string;
  /** Reject every request the way a fetch does with no connection. */
  isOffline?: boolean;
  onAppServerRequest?: (request: AppServerRequest) => void;
}

function requireCapability(capabilities: readonly Capability[], capability: Capability, what: string): void {
  if (!capabilities.includes(capability)) throw new TypeError(`${what} needs the ${capability} capability. Turn it on in shopify.extension.toml.`);
}

function readMethod(input: string | URL | Request, init: RequestInit | undefined): string {
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  return method.toUpperCase();
}

function readBodyText(init: RequestInit | undefined): string | undefined {
  return typeof init?.body === "string" ? init.body : undefined;
}

async function answerAppServer(settings: ExtensionFetchSettings, input: string | URL | Request, init: RequestInit | undefined): Promise<Response> {
  requireCapability(settings.capabilities, "network_access", "Calling an app server");
  if (settings.isOffline) throw new TypeError("Failed to fetch: the preview is set to offline.");
  const url = readUrl(input);
  const method = readMethod(input, init);
  settings.onAppServerRequest?.({ method, url, body: readBodyText(init) });
  if (settings.delayMs) await waitFor(settings.delayMs);
  if (settings.failureMessage !== undefined) return createJsonResponse({ message: settings.failureMessage }, SERVER_ERROR_STATUS);
  const answer = settings.appServer[`${method} ${url}`];
  if (!answer) throw new Error(`The preview has no answer for ${method} ${url}. Add it to the scenario's appServer.`);
  if (answer.delayMs) await waitFor(answer.delayMs);
  if (answer.rejectWith !== undefined) throw new TypeError(answer.rejectWith);
  return createJsonResponse(answer.body ?? {}, answer.status ?? 200);
}

/**
 * The `fetch` of a checkout or customer account preview. It answers the Storefront API and the Customer Account
 * API from GraphQL fixtures, and the app's own server from a table of answers. Every other URL rejects, so a
 * template never reaches a real network. Capabilities are enforced as Shopify enforces them.
 */
export function createExtensionFetchStandIn(settings: ExtensionFetchSettings): FetchStandIn {
  const graphqlFetch = createFetchStandIn({
    graphql: settings.graphql,
    server: settings.server,
    delayMs: settings.delayMs,
    failureMessage: settings.failureMessage,
    isOffline: settings.isOffline,
    endpoint: GRAPHQL_ENDPOINT,
  });
  return async (input, init) => {
    const url = readUrl(input);
    if (STOREFRONT_PATTERN.test(url)) requireCapability(settings.capabilities, "api_access", "The Storefront API");
    if (STOREFRONT_PATTERN.test(url) || CUSTOMER_ACCOUNT_PATTERN.test(url)) return graphqlFetch(input, init);
    if (APP_SERVER_PATTERN.test(url)) return answerAppServer(settings, input, init);
    return graphqlFetch(input, init);
  };
}
