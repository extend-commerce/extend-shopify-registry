import Link from "next/link";

import { groupTemplatesBySurface } from "@/lib/polish/templates/catalogue";
import { describeTargetKinds } from "@/lib/polish/templates/describe-target-kinds";
import { REGISTERED_TEMPLATES } from "@/lib/polish/templates/registered-templates";

export default function GalleryIndexPage() {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-[1.25rem] leading-7 font-(--es-font-weight-bold)">Templates</h1>
        <p className="text-(color:--es-text-secondary)">
          Whole admin pages and POS extensions, written from Shopify&rsquo;s own patterns. Pick one, check it live, then
          hand it to your agent.
        </p>
      </header>
      {groupTemplatesBySurface(REGISTERED_TEMPLATES).map((group) => (
        <section key={group.surface} aria-labelledby={`${group.surface}-templates`} className="flex flex-col gap-3">
          <h2 id={`${group.surface}-templates`} className="text-[0.9375rem] font-(--es-font-weight-bold)">
            {group.heading}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {group.entries.map((entry) => (
              <li key={entry.name}>
                <Link
                  href={entry.galleryPath}
                  className="flex h-full flex-col gap-1 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border) outline-offset-2 transition-[box-shadow] duration-150 ease-[cubic-bezier(.19,.91,.38,1)] focus-visible:outline-2 focus-visible:outline-(--es-border-focus) fine-hover:ring-(color:--es-border-hover)"
                >
                  <span className="font-(--es-font-weight-bold)">{entry.title}</span>
                  {entry.surface === "pos" ? (
                    <span className="text-(color:--es-text-secondary)">{describeTargetKinds(entry)}</span>
                  ) : null}
                  <span className="text-(color:--es-text-secondary)">{entry.whenToUse}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
