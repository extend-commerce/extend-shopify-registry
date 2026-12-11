export function SiteFooter() {
  return (
    <footer className="border-t border-(color:--es-border) pt-6 text-(color:--es-text-secondary)">
      <a
        className="text-(color:--es-text-link) fine-hover:underline"
        href="https://github.com/extend-commerce/extend-shopify-registry"
      >
        GitHub
      </a>{" "}
      · Not affiliated with Shopify. &ldquo;Polaris&rdquo; and the admin
      design belong to Shopify. This project only helps your app match them.
    </footer>
  );
}
