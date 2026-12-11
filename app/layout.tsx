import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "extend-shopify",
  description:
    "Shopify admin UI components as a shadcn registry, plus templates, rules and an MCP server so agents build polished admin pages and copy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Same ShopifyInter stylesheet the Shopify admin loads */}
        <link
          rel="stylesheet"
          href="https://cdn.shopify.com/static/fonts/shopifyinter/v0/styles.css"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
