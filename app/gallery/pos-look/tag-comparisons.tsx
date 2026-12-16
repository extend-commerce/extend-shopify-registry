"use client";

import { type CSSProperties, useEffect, useRef } from "react";

import { GUESSED_ICON_NAMES } from "../_pos/elements/icon-drawings";
import { KNOWN_POS_ICONS } from "../_pos/known-package-surface";
import { applyLookVariables } from "../_pos/look/apply-look-variables";
import type { ComparisonView } from "./calibration-model";
import { FitToWidth } from "./fit-to-width";
import { SAMPLE_LIST_ROWS, SAMPLE_LIST_TEMPLATES } from "./layout-samples";
import { ShopifyScreenshot } from "./shopify-screenshot";

// Shopify's component images are 1296 by 1200 pixels at 2x: a 648 by 600 point canvas with a dot every 19 points.
// The samples are drawn on the same canvas, inset as the image has it (80 points from each side for most).
const CANVAS_WIDTH = 648;
const CANVAS_HEIGHT = 600;
const DOT_SPACING = 19;

const CANVAS_STYLE: CSSProperties = {
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  boxSizing: "border-box",
  backgroundColor: "var(--pos-color-surface)",
  backgroundImage: "radial-gradient(circle, #dcdce0 1.2px, transparent 1.6px)",
  backgroundSize: `${DOT_SPACING}px ${DOT_SPACING}px`,
  backgroundPosition: "10px 10px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  // A transformed box is the containing block of a fixed-position modal or picker, so they stay on the canvas.
  transform: "translateZ(0)",
  overflow: "hidden",
  // Shopify's modal image has no backdrop.
  ["--pos-color-scrim" as string]: "transparent",
};

function toIconFigure(name: string): string {
  const isGeneric = GUESSED_ICON_NAMES.includes(name);
  const frame = isGeneric ? "border border-dashed border-current p-1" : "border border-transparent p-1";
  return `<figure data-icon="${name}" ${isGeneric ? "data-generic" : ""} class="m-0 grid justify-items-center gap-1 ${frame}"><s-icon type="${name}" size="large-100"></s-icon><figcaption class="text-center text-[11px]">${name}${isGeneric ? " (generic glyph)" : ""}</figcaption></figure>`;
}

const ICON_SHEET_HTML = KNOWN_POS_ICONS.map(toIconFigure).join("");

function openSamples(root: HTMLElement, comparisons: readonly ComparisonView[]): void {
  const list = root.querySelector("#sample-list");
  if (list) Object.assign(list, { rows: SAMPLE_LIST_ROWS, itemTemplates: SAMPLE_LIST_TEMPLATES });
  for (const comparison of comparisons) {
    if (!comparison.opens) continue;
    const target = root.querySelector(`#${comparison.id} ${comparison.opens}`);
    if (target && "show" in target && typeof target.show === "function") target.show();
  }
}

function isExtra(comparison: ComparisonView): boolean {
  return comparison.tags.length === 0;
}

function describeMissingScreenshot(tags: readonly string[]): string {
  return tags.length === 1 ? `Shopify has no screenshot for ${tags[0]}.` : `Shopify has no screenshot for ${tags.join(", ")}.`;
}

/**
 * Each tag's stand-in on Shopify's own canvas, beside Shopify's screenshot. A client component with plain props: the elements
 * extend HTMLElement, which the server does not have, so they load in the browser only.
 */
export function TagComparisons({ comparisons }: { comparisons: readonly ComparisonView[] }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    applyLookVariables(root);
    void import("../_pos/elements/define-pos-elements").then(({ definePosElements }) => {
      definePosElements();
      openSamples(root, comparisons);
    });
  }, [comparisons]);

  return (
    <div ref={rootRef} className="flex flex-col gap-10">
      {comparisons.map((comparison) => (
        <section key={comparison.id} id={comparison.id} aria-labelledby={`${comparison.id}-heading`} data-tags={comparison.tags.join(" ")} className="flex flex-col gap-3">
          <h3 id={`${comparison.id}-heading`} className="font-(--es-font-weight-bold)">
            {comparison.name}
          </h3>
          {comparison.note ? <p className="max-w-[60rem] text-(color:--es-text-secondary)">{comparison.note}</p> : null}
          <div className="grid grid-cols-1 gap-6 min-[1100px]:grid-cols-2">
            <figure className="m-0 flex min-w-0 flex-col gap-2">
              <figcaption className="text-(color:--es-text-secondary)">{isExtra(comparison) ? "The stand-in" : "The stand-in, drawn at Shopify’s docs example"}</figcaption>
              <FitToWidth width={CANVAS_WIDTH} height={CANVAS_HEIGHT}>
                <div
                  data-testid="stand-in"
                  style={{ ...CANVAS_STYLE, paddingInline: comparison.insetInline, alignItems: comparison.isCentered ? "center" : "stretch" }}
                  dangerouslySetInnerHTML={{ __html: comparison.html }}
                />
              </FitToWidth>
            </figure>
            {isExtra(comparison) ? null : (
              <figure className="m-0 flex min-w-0 flex-col gap-2">
                <figcaption className="text-(color:--es-text-secondary)">Shopify&apos;s screenshot</figcaption>
                {comparison.screenshotUrl ? (
                  <FitToWidth width={CANVAS_WIDTH} height={CANVAS_HEIGHT}>
                    <ShopifyScreenshot url={comparison.screenshotUrl} label={`Shopify’s screenshot of ${comparison.name}`} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} />
                  </FitToWidth>
                ) : (
                  <p data-testid="no-screenshot" className="m-0 max-w-[40rem]">
                    {describeMissingScreenshot(comparison.tags)}
                  </p>
                )}
              </figure>
            )}
          </div>
          {comparison.exampleUrl ? (
            <a className="w-fit text-(color:--es-text-link) fine-hover:underline" href={comparison.exampleUrl}>
              Shopify&apos;s docs example for {comparison.name}
            </a>
          ) : null}
        </section>
      ))}
    </div>
  );
}

/** Every icon name in Shopify's list, drawn by the stand-in. A name with no drawing shows the generic glyph, which is a guess. */
export function IconSheet() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    applyLookVariables(root);
    void import("../_pos/elements/define-pos-elements").then(({ definePosElements }) => definePosElements());
  }, []);

  return <div ref={rootRef} data-testid="icon-sheet" className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-4 bg-(--es-surface) p-4" dangerouslySetInnerHTML={{ __html: ICON_SHEET_HTML }} />;
}
