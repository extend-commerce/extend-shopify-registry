"use client";

import { type CSSProperties, useEffect, useRef } from "react";

import { KNOWN_POS_ICONS } from "../_pos/known-package-surface";
import { applyLookVariables } from "../_pos/look/apply-look-variables";
import { screenshotPath } from "../_pos/look/pos-look-tokens";
import manifest from "../_pos/look/screenshots-manifest.json";
import { FORM_SAMPLES } from "./form-samples";
import { LAYOUT_SAMPLES, SAMPLE_LIST_ROWS, SAMPLE_LIST_TEMPLATES } from "./layout-samples";

const SCREENSHOT_BASE_URL = `https://raw.githubusercontent.com/${manifest.repository}/${manifest.commit}/`;

// Shopify's component images are 1296 by 1200 pixels at 2x. They show the component 80 points in from each side
// of a 648 by 600 point canvas, with a dot every 19 points, so the samples are drawn on the same canvas.
const CANVAS_WIDTH = 648;
const CANVAS_HEIGHT = 600;
const CANVAS_INSET = 80;
const DOT_SPACING = 19;

const CANVAS_STYLE: CSSProperties = {
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  paddingInline: CANVAS_INSET,
  backgroundColor: "var(--pos-color-surface)",
  backgroundImage: "radial-gradient(circle, #dcdce0 1.2px, transparent 1.6px)",
  backgroundSize: `${DOT_SPACING}px ${DOT_SPACING}px`,
  backgroundPosition: "10px 10px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  // A transformed box is the containing block of a fixed-position modal, so the modal stays on the canvas.
  transform: "translateZ(0)",
  overflow: "hidden",
  // Shopify's modal image has no backdrop.
  ["--pos-color-scrim" as string]: "transparent",
};

const ICON_SHEET_HTML = KNOWN_POS_ICONS.map((name) => `<figure class="m-0 grid justify-items-center gap-1"><s-icon type="${name}" size="large-100"></s-icon><figcaption class="text-[11px]">${name}</figcaption></figure>`).join("");

// Temporary: shows the elements of tickets 39 and 40 until the preview host (ticket 9) and the
// calibration page (ticket 15) take over. Delete it then.
export default function PosLayoutElementsPage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    applyLookVariables(root);
    // The elements extend HTMLElement, which the server does not have, so they load in the browser only.
    void import("../_pos/elements/define-pos-elements").then(({ definePosElements }) => {
      definePosElements();
      const list = root.querySelector("#sample-list");
      if (list) Object.assign(list, { rows: SAMPLE_LIST_ROWS, itemTemplates: SAMPLE_LIST_TEMPLATES });
      for (const modalId of LAYOUT_SAMPLES.flatMap((sample) => (sample.opensModal ? [sample.opensModal] : []))) {
        root.querySelector<HTMLElement & { show(): void }>(`#${modalId}`)?.show();
      }
      for (const picker of root.querySelectorAll("[data-open-pickers] > *")) if ("show" in picker && typeof picker.show === "function") picker.show();
    });
  }, []);

  return (
    <div ref={rootRef} className="mx-auto max-w-[1400px] p-6">
      <p className="mb-6 text-sm">
        Temporary page for tickets 39, 40 and 41. It draws the layout, action, feedback, media and form elements in light mode next to Shopify&apos;s own screenshots, on the same canvas. Ticket 9 and the calibration page replace it.
      </p>
      {[...LAYOUT_SAMPLES.map((sample) => ({ sample, isFramed: true })), ...FORM_SAMPLES.map((sample) => ({ sample, isFramed: false }))].map(({ sample, isFramed }) => (
        <section key={sample.name} className="mb-8 grid grid-cols-[648px_648px] items-start gap-6">
          <div>
            <h2 className="mb-2 text-sm font-semibold">{sample.name}</h2>
            <div
              style={isFramed ? { ...CANVAS_STYLE, alignItems: sample.isCentered ? "center" : "stretch" } : { minHeight: sample.height ?? "120px", height: sample.height }}
              dangerouslySetInnerHTML={{ __html: sample.html }}
            />
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Shopify&apos;s screenshot</h2>
            {sample.screenshot ? (
              // eslint-disable-next-line @next/next/no-img-element -- A pinned image on another host, not part of the site.
              <img src={`${SCREENSHOT_BASE_URL}${screenshotPath(sample.screenshot)}`} alt={`Shopify's ${sample.name} image`} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} />
            ) : (
              <p className="text-sm">Shopify has no image for this tag.</p>
            )}
          </div>
        </section>
      ))}
      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold">s-icon: every name in Shopify&apos;s list. A dashed name shows the generic glyph, which is a guess.</h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-4 bg-white p-4" dangerouslySetInnerHTML={{ __html: ICON_SHEET_HTML }} />
      </section>
    </div>
  );
}
