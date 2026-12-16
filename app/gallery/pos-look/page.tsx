import type { Metadata } from "next";

import { SiteHeader } from "@/components/site-header";

import { GUESSED_ICON_NAMES } from "../_pos/elements/icon-drawings";
import { KNOWN_POS_ICONS } from "../_pos/known-package-surface";
import { CALIBRATION } from "../_pos/look/pos-look-tokens";
import {
  listGuessedRows,
  listTagComparisons,
  listTokenRows,
  PINNED_BRANCH,
  PINNED_COMMIT_SHORT,
  PINNED_REPOSITORY_URL,
  TAG_SAMPLES,
  toComparisonView,
  toSampleId,
} from "./calibration-model";
import { IconSheet, TagComparisons } from "./tag-comparisons";
import { AllTokensSection, GuessedTokensSection } from "./token-sections";

export const metadata: Metadata = {
  title: "POS look calibration",
  robots: { index: false },
};

function describeCoverage(tagCount: number, tagsWithoutScreenshot: string): string {
  return `All ${tagCount} tags are covered. Shopify has no screenshot for ${tagsWithoutScreenshot}, and the page says so beside each`;
}

function describeCalibration(): string {
  return CALIBRATION.device === "none" ? "No device has been checked yet, so every value here is a measurement from Shopify’s screenshots or a guess" : `Last checked against ${CALIBRATION.device} on ${CALIBRATION.date}`;
}

export default function PosLookPage() {
  const guessedRows = listGuessedRows();
  const tokenRows = listTokenRows();
  const views = TAG_SAMPLES.map(toComparisonView);
  const comparisons = views.filter((view) => view.tags.length > 0);
  const extraStates = views.filter((view) => view.tags.length === 0);
  const tagComparisons = listTagComparisons();
  const noScreenshotList = new Intl.ListFormat("en", { type: "conjunction" }).format(tagComparisons.filter((comparison) => !comparison.hasScreenshot).map((comparison) => comparison.tag));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[88rem] flex-col gap-10 px-6 py-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-[1.25rem] leading-7 font-(--es-font-weight-bold)">POS look calibration</h1>
          <p className="max-w-[60rem]">
            This page is for reviewers. It shows every look value of the POS previewer with where it came from, and each POS tag drawn by the previewer next to Shopify&apos;s own screenshot of it. The preview is approximate.
          </p>
          <p className="max-w-[60rem] font-(--es-font-weight-medium)">{describeCalibration()}</p>
          <p className="max-w-[60rem] text-(color:--es-text-secondary)">
            Shopify&apos;s screenshots are loaded by link from{" "}
            <a className="text-(color:--es-text-link) fine-hover:underline" href={PINNED_REPOSITORY_URL}>
              Shopify/ui-extensions at commit {PINNED_COMMIT_SHORT}
            </a>{" "}
            (branch {PINNED_BRANCH}). They aren&apos;t copied into this repo. Shopify&apos;s component images are light, so this page draws light.
          </p>
        </header>

        <GuessedTokensSection rows={guessedRows} />

        <section aria-labelledby="tags-heading" className="flex flex-col gap-6">
          <h2 id="tags-heading" className="text-[1.125rem] font-(--es-font-weight-bold)">
            Every tag next to Shopify&apos;s screenshot ({tagComparisons.length})
          </h2>
          <p className="max-w-[60rem] text-(color:--es-text-secondary)">
            Each stand-in sits on a canvas of the same size as Shopify&apos;s image, 648 by 600 points. Shopify didn&apos;t capture its images at one zoom. Most match the stand-in point for point, and a few are zoomed in. Their notes say so.
          </p>
          <p className="max-w-[60rem] text-(color:--es-text-secondary)">{describeCoverage(tagComparisons.length, noScreenshotList)}</p>
          <nav aria-label="Tags" className="flex flex-wrap gap-x-4 gap-y-1">
            {tagComparisons.map((comparison) => (
              <a key={comparison.tag} data-tag-link={comparison.tag} className="text-(color:--es-text-link) fine-hover:underline" href={`#${toSampleId(comparison.sampleName)}`}>
                {comparison.tag}
              </a>
            ))}
          </nav>
          <TagComparisons comparisons={comparisons} />
        </section>

        <section aria-labelledby="extra-heading" className="flex flex-col gap-6">
          <h2 id="extra-heading" className="text-[1.125rem] font-(--es-font-weight-bold)">
            More states of the same tags ({extraStates.length})
          </h2>
          <p className="max-w-[60rem] text-(color:--es-text-secondary)">Shopify has no image of these, so there&apos;s nothing to compare. They show what the stand-in does where its docs are silent.</p>
          <TagComparisons comparisons={extraStates} />
        </section>

        <section aria-labelledby="icons-heading" className="flex flex-col gap-3">
          <h2 id="icons-heading" className="text-[1.125rem] font-(--es-font-weight-bold)">
            Every icon name
          </h2>
          <p className="max-w-[60rem] text-(color:--es-text-secondary)">
            Shopify&apos;s list of {KNOWN_POS_ICONS.length} names, drawn by the stand-in. Shopify shows only 4 of them in an image. {GUESSED_ICON_NAMES.length} have no drawing of their own and show the generic glyph, marked with a dashed frame. That glyph is a guess.
          </p>
          <IconSheet />
        </section>

        <AllTokensSection rows={tokenRows} />
      </main>
    </>
  );
}
