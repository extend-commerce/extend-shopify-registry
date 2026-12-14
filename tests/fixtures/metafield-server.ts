import type { GraphqlFixture, GraphqlRequest, GraphqlServer } from "@/app/gallery/_pos/apis/fetch-stand-in";

const FIRST_VERSION = 1;

export interface MetafieldServer {
  answer: GraphqlServer;
  /** What the shop holds now. */
  readValue(): string | null;
  /** Changes the stored value as another device would, or as an earlier save that lands late. */
  changeElsewhere(value: string): void;
}

function readSentMetafield({ variables }: GraphqlRequest): { value: string; compareDigest: unknown } {
  const metafields: unknown = typeof variables === "object" && variables !== null ? Reflect.get(variables, "metafields") : undefined;
  const metafield: unknown = Array.isArray(metafields) ? metafields[0] : undefined;
  if (typeof metafield !== "object" || metafield === null) throw new Error("The save sent no metafield.");
  return { value: String(Reflect.get(metafield, "value")), compareDigest: Reflect.get(metafield, "compareDigest") };
}

/** One customer metafield that compares digests the way Shopify's metafieldsSet does. Tests use it in place of fixed answers. */
export function createMetafieldServer(options: { loadQuery: string; saveMutation: string; customerName: string; value: string | null }): MetafieldServer {
  let value = options.value;
  let version = FIRST_VERSION;
  const readDigest = (): string | null => (value === null ? null : `digest-${version}`);

  function store(next: string): void {
    value = next;
    version += 1;
  }

  function answerSave(request: GraphqlRequest): GraphqlFixture {
    const sent = readSentMetafield(request);
    if (sent.compareDigest !== undefined && sent.compareDigest !== readDigest()) {
      return { data: { metafieldsSet: { metafields: [], userErrors: [{ field: ["metafields", "0"], message: "The resource has been updated since it was loaded.", code: "STALE_OBJECT" }] } } };
    }
    store(sent.value);
    return { data: { metafieldsSet: { metafields: [{ value, compareDigest: readDigest() }], userErrors: [] } } };
  }

  return {
    answer(request) {
      if (request.operationName === options.saveMutation) return answerSave(request);
      if (request.operationName !== options.loadQuery) return undefined;
      return { data: { customer: { displayName: options.customerName, metafield: value === null ? null : { value, compareDigest: readDigest() } } } };
    },
    readValue: () => value,
    changeElsewhere: store,
  };
}
