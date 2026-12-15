// The shopify.d.ts that Shopify's CLI writes for a customer account extension, with the module paths set to .tsx. It types the
// `shopify` global for each target file. It is not in the registry item: the CLI writes its own.
import '@shopify/ui-extensions';

//@ts-ignore
declare module './src/MenuItem.tsx' {
  const shopify: import('@shopify/ui-extensions/customer-account.order.action.menu-item.render').Api;
  const globalThis: { shopify: typeof shopify };
}

//@ts-ignore
declare module './src/ActionModal.tsx' {
  const shopify: import('@shopify/ui-extensions/customer-account.order.action.render').Api;
  const globalThis: { shopify: typeof shopify };
}
