"use client";

import { useState } from "react";

import { SegmentedControl } from "../../_components/segmented-control";
import type { HostWidth } from "../runtime/page-parts";
import { ExtensionFrame } from "./extension-frame";
import { HOST_WIDTHS, HOST_WIDTH_LABELS, isHostWidth } from "./frame-width";

const APPROXIMATE_NOTE =
  "This preview is approximate. It draws stand-ins for Shopify’s checkout and customer account pages, and Shopify offers no browser preview. Check in a development store before release.";

const WIDTH_CHOICES = HOST_WIDTHS.map((width) => ({ key: width, label: HOST_WIDTH_LABELS[width] }));

interface PreviewChoices {
  width: HostWidth;
  stateKey: string;
}

function toSearchParams({ width, stateKey }: PreviewChoices): URLSearchParams {
  return new URLSearchParams({ state: stateKey, width });
}

/** The state and width switches and the framed preview of one checkout or customer account scenario. The page URL keeps both choices. */
export function ExtensionFramedPreview({ name, states, initialState, initialWidth }: { name: string; states: readonly { key: string; label: string }[]; initialState: string; initialWidth: HostWidth }) {
  const [choices, setChoices] = useState<PreviewChoices>({ width: initialWidth, stateKey: initialState });

  function choose(change: Partial<PreviewChoices>): void {
    const next = { ...choices, ...change };
    setChoices(next);
    window.history.replaceState(null, "", `?${toSearchParams(next)}`);
  }

  return (
    <section aria-label="Preview" className="flex flex-col gap-4 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <SegmentedControl label="State" choices={[...states]} value={choices.stateKey} onChange={(stateKey) => choose({ stateKey })} />
        <SegmentedControl
          label="Width"
          choices={WIDTH_CHOICES}
          value={choices.width}
          onChange={(width) => {
            if (isHostWidth(width)) choose({ width });
          }}
        />
      </div>
      <ExtensionFrame width={choices.width} src={`/gallery/${name}/preview?${toSearchParams(choices)}`} title={`${name} preview`} />
      <p className="text-(color:--es-text-secondary)">{APPROXIMATE_NOTE}</p>
    </section>
  );
}
