"use client";

import { useState } from "react";

import { SegmentedControl } from "../../_components/segmented-control";
import type { PosDevice } from "../apis/stand-in-settings";
import { POS_DEVICES, POS_DEVICE_LABELS } from "./pos-device";
import { PosDeviceFrame } from "./pos-device-frame";

const APPROXIMATE_NOTE =
  "This preview is approximate. Shopify\u2019s POS app draws these components natively, and Shopify offers no browser preview. Check on a device before release.";

const DEVICE_CHOICES = POS_DEVICES.map((device) => ({ key: device, label: POS_DEVICE_LABELS[device] }));

function isPosDevice(value: string): value is PosDevice {
  return POS_DEVICES.some((device) => device === value);
}

/** The device switch, the state switch and the framed preview of one POS scenario. The page URL keeps both choices. */
export function PosFramedPreview({ name, states, initialState, initialDevice }: { name: string; states: readonly { key: string; label: string }[]; initialState: string; initialDevice: PosDevice }) {
  const [device, setDevice] = useState(initialDevice);
  const [stateKey, setStateKey] = useState(initialState);
  const parameters = new URLSearchParams({ state: stateKey, device });

  function keepInUrl(nextDevice: PosDevice, nextState: string): void {
    window.history.replaceState(null, "", `?${new URLSearchParams({ state: nextState, device: nextDevice })}`);
  }

  return (
    <section aria-label="Preview" className="flex flex-col gap-4 rounded-(--es-popover-radius) bg-(--es-surface) p-4 ring-1 ring-(color:--es-border)">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <SegmentedControl
          label="State"
          choices={[...states]}
          value={stateKey}
          onChange={(chosen) => {
            setStateKey(chosen);
            keepInUrl(device, chosen);
          }}
        />
        <SegmentedControl
          label="Device"
          choices={DEVICE_CHOICES}
          value={device}
          onChange={(chosen) => {
            if (!isPosDevice(chosen)) return;
            setDevice(chosen);
            keepInUrl(chosen, stateKey);
          }}
        />
      </div>
      <PosDeviceFrame device={device} src={`/gallery/${name}/preview?${parameters}`} title={`${name} preview`} />
      <p className="text-(color:--es-text-secondary)">{APPROXIMATE_NOTE}</p>
    </section>
  );
}
