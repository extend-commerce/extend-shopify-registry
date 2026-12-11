"use client";

import { useEffect, useRef } from "react";

import { applyLookVariables } from "../_pos/look/apply-look-variables";
import { screenshotPath } from "../_pos/look/pos-look-tokens";
import manifest from "../_pos/look/screenshots-manifest.json";
import { FORM_SAMPLES } from "./form-samples";
import { LAYOUT_SAMPLES, SAMPLE_LIST_ROWS, SAMPLE_LIST_TEMPLATES } from "./layout-samples";

const SCREENSHOT_BASE_URL = `https://raw.githubusercontent.com/${manifest.repository}/${manifest.commit}/`;

// Temporary: shows the layout elements of ticket 39 until the preview host (ticket 9) and the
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
      for (const picker of root.querySelectorAll("[data-open-pickers] > *")) if ("show" in picker && typeof picker.show === "function") picker.show();
    });
  }, []);

  return (
    <div ref={rootRef} className="mx-auto max-w-[1400px] p-6">
      <p className="mb-6 text-sm">
        Temporary page for tickets 39 and 41. It draws the layout elements and the 13 form elements in light mode next to Shopify&apos;s own screenshots. Ticket 9 and the calibration page replace it.
      </p>
      {[...LAYOUT_SAMPLES, ...FORM_SAMPLES].map((sample) => (
        <section key={sample.name} className="mb-8 grid grid-cols-2 items-start gap-6">
          <div>
            <h2 className="mb-2 text-sm font-semibold">{sample.name}</h2>
            <div className="bg-gray-100 p-6" style={{ minHeight: sample.height ?? "120px", height: sample.height }} dangerouslySetInnerHTML={{ __html: sample.html }} />
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Shopify&apos;s screenshot</h2>
            {sample.screenshot ? (
              // eslint-disable-next-line @next/next/no-img-element -- A pinned image on another host, not part of the site.
              <img src={`${SCREENSHOT_BASE_URL}${screenshotPath(sample.screenshot)}`} alt={`Shopify's ${sample.name} image`} className="w-full max-w-[648px]" />
            ) : (
              <p className="text-sm">Shopify has no image for this tag.</p>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
