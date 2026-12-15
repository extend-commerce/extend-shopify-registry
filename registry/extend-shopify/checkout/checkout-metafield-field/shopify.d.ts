// The shopify.d.ts that Shopify's CLI writes for a checkout extension, with the module path set to .tsx. It types the
// `shopify` global for the target file. It is not in the registry item: the CLI writes its own.
import '@shopify/ui-extensions';

//@ts-ignore
declare module './src/MetafieldField.tsx' {
  const shopify: import('@shopify/ui-extensions/purchase.checkout.block.render').Api;
  const globalThis: { shopify: typeof shopify };
}
