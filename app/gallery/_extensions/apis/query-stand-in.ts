import type { GraphQLError, StandardApi } from "@shopify/ui-extensions/checkout";
import { z } from "zod";

import type { FetchStandIn } from "../../_pos/apis/fetch-stand-in";

const STOREFRONT_URL = "shopify:storefront/api/2026-10/graphql.json";
const PREVIEW_ERROR_EXTENSIONS: GraphQLError["extensions"] = { requestId: "preview-request", code: "PREVIEW_ERROR" };

const answerSchema = z.object({
  data: z.unknown().optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

// The caller names the shape of `data`, as with Shopify's own generic `query`. The fixture is the only thing that could check it.
function trustCallerType<Data>(value: unknown): Data {
  return value as Data;
}

/**
 * `shopify.query`: a Storefront API call, answered from the same fixtures as `fetch`. Like Shopify's, it resolves with
 * `{ data, errors }` and rejects only when it cannot reach the API, for example without the `api_access` capability.
 */
export function createQueryStandIn(fetchStandIn: FetchStandIn): StandardApi["query"] {
  return async function query<Data = unknown, Variables = Record<string, unknown>>(queryText: string, options?: { variables?: Variables }): Promise<{ data?: Data; errors?: GraphQLError[] }> {
    const response = await fetchStandIn(STOREFRONT_URL, { method: "POST", body: JSON.stringify({ query: queryText, variables: options?.variables }) });
    const answer = answerSchema.parse(await response.json());
    return {
      ...(answer.data === undefined ? {} : { data: trustCallerType<Data>(answer.data) }),
      ...(answer.errors ? { errors: answer.errors.map(({ message }) => ({ message, extensions: PREVIEW_ERROR_EXTENSIONS })) } : {}),
    };
  };
}
