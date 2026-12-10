"use client";

import { useState } from "react";

import { type AppSettings, type PreferenceLink } from "@/registry/extend-shopify/blocks/settings-page/app-settings";
import { DEFAULT_PREFERENCE_LINKS } from "@/registry/extend-shopify/blocks/settings-page/app-settings";
import { SettingsPage } from "@/registry/extend-shopify/blocks/settings-page/settings-page";

import { SaveBarStrip } from "../_components/save-bar-strip";
import { installAppBridgeStandIn } from "../_lib/app-bridge-stand-in";
import { type PreviewSelection } from "./preview-definitions";
import { getDataSettings, getSettingsPageScene } from "./settings-page-sample-data";

const LEARN_MORE_URL = "https://help.shopify.com";
const RETRY_LOAD_DELAY_MS = 600;
const SAVE_DELAY_MS = 500;

// The links go nowhere in the gallery, so they point at the page itself.
const PREVIEW_PREFERENCE_LINKS: PreferenceLink[] = DEFAULT_PREFERENCE_LINKS.map((link) => ({ ...link, href: "#" }));

// Templates read the global `shopify`, so it must exist before the page renders.
installAppBridgeStandIn();

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function SettingsPagePreview({ selection }: { selection: PreviewSelection }) {
  const scene = getSettingsPageScene(selection.state);
  const [settings, setSettings] = useState<AppSettings | null>(scene.settings);
  const [isLoading, setIsLoading] = useState(scene.isLoading);
  const [isAccountConnected, setIsAccountConnected] = useState(false);
  // Resetting loads the defaults again, so the page remounts and its form starts over.
  const [resetCount, setResetCount] = useState(0);

  // A real app saves on its backend. The preview keeps the settings in memory.
  async function save(values: AppSettings): Promise<void> {
    await wait(SAVE_DELAY_MS);
    if (scene.shouldSaveFail) throw new Error("The preview makes every save fail in this state");
    setSettings(values);
  }

  // Retry loads the settings from the data scene, as a successful request would.
  async function retryLoad(): Promise<void> {
    setIsLoading(true);
    await wait(RETRY_LOAD_DELAY_MS);
    setSettings(getDataSettings());
    setIsLoading(false);
  }

  return (
    <SaveBarStrip>
      <SettingsPage
        key={resetCount}
        settings={settings}
        isLoading={isLoading}
        isAccountConnected={isAccountConnected}
        preferenceLinks={PREVIEW_PREFERENCE_LINKS}
        learnMoreHref={LEARN_MORE_URL}
        onSave={save}
        onRetryLoad={retryLoad}
        onConnectAccount={() => setIsAccountConnected(true)}
        onDisconnectAccount={() => setIsAccountConnected(false)}
        onResetSettings={() => {
          setSettings(getDataSettings());
          setResetCount((count) => count + 1);
        }}
      />
    </SaveBarStrip>
  );
}
