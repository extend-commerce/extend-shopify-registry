const NOT_API_MEMBERS: ReadonlySet<string> = new Set(["then", "toJSON"]);

/**
 * Reading a `shopify` member the preview has not drawn throws and names it, so a template that needs it fails in
 * the preview and not quietly. `describeMissing` can say more than "not drawn", for example that Shopify only gives
 * the member to other targets.
 */
export function failOnMissingApi<T extends object>(shopify: T, describeMissing: (member: string) => string): T {
  return new Proxy(shopify, {
    get(target, key, receiver) {
      if (typeof key === "string" && !NOT_API_MEMBERS.has(key) && !(key in target)) throw new Error(describeMissing(key));
      return Reflect.get(target, key, receiver);
    },
  });
}

export function describeNotDrawn(member: string): string {
  return `shopify.${member} is not drawn by the Polish preview. Check it on a store.`;
}
