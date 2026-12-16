"use client";

import { useState } from "react";

import { SegmentedControl } from "../../_components/segmented-control";
import type { PosDevice } from "../apis/stand-in-settings";
import { type LookMode, LOOK_MODES } from "../look/pos-look-tokens";
import { POS_DEVICES, POS_DEVICE_LABELS } from "./pos-device";
import { PosDeviceFrame } from "./pos-device-frame";

const APPROXIMATE_NOTE =
  "This preview is approximate. Shopify\u2019s POS app draws these components natively, and Shopify offers no browser preview. Check on a device before release.";

const DEVICE_CHOICES = POS_DEVICES.map((device) => ({ key: device, label: POS_DEVICE_LABELS[device] }));

const MODE_CHOICES = LOOK_MODES.map((mode) => ({ key: mode, label: mode === "dark" ? "Dark" : "Light" }));

function isPosDevice(value: string): value is PosDevice {
  return POS_DEVICES.some((device) => device === value);
}

function isLookMode(value: string): value is LookMode {
  return LOOK_MODES.some((mode) => mode === value);
}

interface PreviewChoices {
  device: PosDevice;
  stateKey: string;
  mode: LookMode;
}

function toSearchParams({ device, stateKey, mode }: PreviewChoices): URLSearchParams {
  return new URLSearchParams({ state: stateKey, device, mode });
}

/** The state, device and mode switches and the framed preview of one POS scenario. The page URL keeps all three choices. */
export function PosFramedPreview({ name, states, initialState, initialDevice, initialMode }: { name: string; states: readonly { key: string; label: string }[]; initialState: string; initialDevice: PosDevice; initialMode: LookMode }) {
  const [choices, setChoices] = useState<PreviewChoices>({ device: initialDevice, stateKey: initialState, mode: initialMode });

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
          label="Device"
          choices={DEVICE_CHOICES}
          value={choices.device}
          onChange={(device) => {
            if (isPosDevice(device)) choose({ device });
          }}
        />
        <SegmentedControl
          label="Mode"
          choices={MODE_CHOICES}
          value={choices.mode}
          onChange={(mode) => {
            if (isLookMode(mode)) choose({ mode });
          }}
        />
      </div>
      <PosDeviceFrame device={choices.device} mode={choices.mode} src={`/gallery/${name}/preview?${toSearchParams(choices)}`} title={`${name} preview`} />
      <p className="text-(color:--es-text-secondary)">{APPROXIMATE_NOTE}</p>
    </section>
  );
}
