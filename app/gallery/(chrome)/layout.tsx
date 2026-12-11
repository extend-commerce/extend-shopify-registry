import { SiteHeader } from "@/components/site-header";

import { PolarisScript } from "../_lib/polaris-script";

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <div className="flex-1 bg-(--es-surface-tertiary)">
        <PolarisScript />
        <main className="mx-auto flex w-full max-w-[72rem] flex-col gap-6 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
