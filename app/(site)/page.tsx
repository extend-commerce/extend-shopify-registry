import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";

const LINK_CLASS =
  "w-fit rounded-md text-(color:--es-text-link) outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:underline";

function Entry({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      {children}
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-[44rem] flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-[1.25rem] leading-7 font-(--es-font-weight-bold)">Extend Shopify</h1>
        <p>Shopify admin UI components, plus templates, rules and an MCP server, so agents build polished admin pages and copy</p>
      </header>

      <div className="flex flex-col gap-4">
        <Entry>
          <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Components</h2>
          <p className="text-(color:--es-text-secondary)">
            Admin components that Polaris doesn&apos;t ship, as a shadcn registry you install into your app
          </p>
          <Link href="/components" className={LINK_CLASS}>
            Install components
          </Link>
        </Entry>
        <Entry>
          <h2 className="text-[0.9375rem] font-(--es-font-weight-bold)">Templates and rules for agents</h2>
          <p className="text-(color:--es-text-secondary)">
            Whole admin page templates and Shopify&apos;s design and copy rules, served to your coding agent
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/gallery" className={LINK_CLASS}>
              Browse templates
            </Link>
            <Link href="/setup" className={LINK_CLASS}>
              Set up your agent
            </Link>
          </div>
        </Entry>
      </div>

      <SiteFooter />
    </main>
  );
}
