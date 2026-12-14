import { describe, expect, it } from "vitest";
import { z } from "zod";

import { countVariants, createListSelectServer, lookupInventedVariant } from "./pos-list-select-server";

const PAGE_SIZE = 50;

const pageSchema = z.object({
  products: z.object({
    nodes: z.array(z.object({ id: z.string(), title: z.string(), variantsCount: z.object({ count: z.number() }) })),
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
  }),
});
const productsAnswerSchema = z.object({ data: pageSchema.optional(), errors: z.unknown().optional(), delayMs: z.number().optional() });

type ProductVariables = { query?: string; after?: string | null; first?: number };

function askForProducts(server: ReturnType<typeof createListSelectServer>, variables: ProductVariables) {
  const answer = server({ operationName: "FindProducts", variables: { first: PAGE_SIZE, after: null, query: "status:active", ...variables } });
  return productsAnswerSchema.parse(answer);
}

function findProducts(server: ReturnType<typeof createListSelectServer>, variables: ProductVariables) {
  const { data, delayMs } = askForProducts(server, variables);
  if (data === undefined) throw new Error("The invented shop answered without data");
  return { data, delayMs };
}

describe("the invented shop of the pos-list-select preview", () => {
  it("pages through every product with cursors and repeats none", () => {
    const server = createListSelectServer({ productCount: 120 });
    const titles: string[] = [];
    let cursor: string | null = null;
    do {
      const { data } = findProducts(server, { after: cursor });
      titles.push(...data.products.nodes.map((node) => node.title));
      cursor = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
    } while (cursor);
    expect(titles).toHaveLength(120);
    expect(new Set(titles).size).toBe(120);
  });

  it("sorts the products by title", () => {
    const { data } = findProducts(createListSelectServer({ productCount: 60 }), {});
    const titles = data.products.nodes.map((node) => node.title);
    expect(titles).toEqual([...titles].sort((first, second) => first.localeCompare(second)));
  });

  it("matches the last word as a prefix and leaves out the filters in the query", () => {
    const { data } = findProducts(createListSelectServer({ productCount: 240 }), { query: "status:active published_status:pos-published canvas tot*" });
    expect(data.products.nodes.length).toBeGreaterThan(0);
    for (const node of data.products.nodes) expect(node.title.toLowerCase()).toMatch(/^canvas tote/);
  });

  it("answers with no products when nothing matches", () => {
    const { data } = findProducts(createListSelectServer(), { query: "zzzz*" });
    expect(data.products.nodes).toEqual([]);
    expect(data.products.pageInfo).toEqual({ hasNextPage: false, endCursor: null });
  });

  it("makes every title long when the state asks for long names", () => {
    const { data } = findProducts(createListSelectServer({ hasLongNames: true }), {});
    for (const node of data.products.nodes) expect(node.title.length).toBeGreaterThan(80);
  });

  it("holds the page after the first and answers the first at once", () => {
    const server = createListSelectServer({ isLoadMoreHeld: true });
    const first = findProducts(server, {});
    expect(first.delayMs).toBeUndefined();
    const later = findProducts(server, { after: first.data.products.pageInfo.endCursor });
    expect(later.delayMs).toBeGreaterThan(60_000);
  });

  it("fails the page after the first for the given number of requests, then answers", () => {
    const server = createListSelectServer({ failedLoadMoreCount: 2 });
    const cursor = findProducts(server, {}).data.products.pageInfo.endCursor;
    expect(askForProducts(server, { after: cursor }).errors).toBeDefined();
    expect(askForProducts(server, { after: cursor }).errors).toBeDefined();
    expect(findProducts(server, { after: cursor }).data.products.nodes.length).toBeGreaterThan(0);
  });

  it("answers a cursor it did not give out with a GraphQL error", () => {
    expect(askForProducts(createListSelectServer(), { after: "garbage" }).errors).toBeDefined();
  });

  it("gives a product's variants in pages, with a product of one, of four and of 120", () => {
    const server = createListSelectServer({ productCount: 240 });
    const counts = new Set([countVariants(5), countVariants(1), countVariants(11)]);
    expect([...counts].sort((first, second) => first - second)).toEqual([1, 4, 120]);
    const answer = server({ operationName: "ProductVariants", variables: { id: "gid://shopify/Product/1011", first: PAGE_SIZE, after: null } });
    const variantNodes = Array.from({ length: PAGE_SIZE }, () => expect.objectContaining({ id: expect.any(String) }));
    expect(answer).toMatchObject({ data: { product: { variants: { nodes: variantNodes, pageInfo: { hasNextPage: true } } } } });
  });

  it("answers a product that does not exist with null", () => {
    const answer = createListSelectServer()({ operationName: "ProductVariants", variables: { id: "gid://shopify/Product/999999", first: PAGE_SIZE, after: null } });
    expect(answer).toEqual({ data: { shop: { currencyCode: "USD" }, product: null } });
  });

  it("does not answer an operation it does not know", () => {
    expect(createListSelectServer()({ operationName: "Other", variables: {} })).toBeUndefined();
  });

  it("finds the variant of a number that the variants list gave out", () => {
    const variant = lookupInventedVariant(1005 * 1000 + 1);
    expect(variant?.productId).toBe(1005);
    expect(lookupInventedVariant(1005 * 1000 + 2)).toBeUndefined();
    expect(lookupInventedVariant(5)).toBeUndefined();
  });
});
