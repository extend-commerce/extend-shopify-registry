import Link from "next/link";

import { PolarisScript } from "../_lib/polaris-script";

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-(--es-surface-tertiary)">
      <PolarisScript />
      <header className="border-b border-(color:--es-border) bg-(--es-surface)">
        <nav
          aria-label="Gallery"
          className="mx-auto flex w-full max-w-[72rem] items-center gap-4 px-6 py-3"
        >
          <span className="font-(--es-font-weight-bold)">Polish</span>
          <Link
            href="/gallery"
            className="text-(color:--es-text-secondary) outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:text-(color:--es-text)"
          >
            Templates
          </Link>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-[72rem] flex-col gap-6 px-6 py-8">{children}</main>
    </div>
  );
}
