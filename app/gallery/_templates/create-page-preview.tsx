"use client";

import { useState } from "react";

import { CreatePage } from "@/registry/extend-shopify/blocks/create-page/create-page";
import { type CreatePriceListDraft } from "@/registry/extend-shopify/blocks/create-page/create-price-list";

import { SaveBarStrip } from "../_components/save-bar-strip";
import { installAppBridgeStandIn } from "../_lib/app-bridge-stand-in";
import { getCreatePageScene } from "./create-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";

const LEARN_MORE_URL = "https://help.shopify.com";
const SAVE_DELAY_MS = 400;
const SLOW_SAVE_DELAY_MS = 800;

// Templates read the global `shopify`, so it must exist before the page renders.
installAppBridgeStandIn();

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function CreatePagePreview({ selection }: { selection: PreviewSelection }) {
  const scene = getCreatePageScene(selection.state);
  const [createdName, setCreatedName] = useState("");
  const [attemptedKeys, setAttemptedKeys] = useState<string[]>([]);

  // A real app creates the price list on its backend. The preview records the name and the keys it was sent, so the created state and the retries can be seen.
  async function create(draft: CreatePriceListDraft, idempotencyKey: string): Promise<void> {
    setAttemptedKeys((keys) => [...keys, idempotencyKey]);
    if (scene.save === "hang") return new Promise(() => undefined);
    await wait(scene.save === "slow" ? SLOW_SAVE_DELAY_MS : SAVE_DELAY_MS);
    if (scene.save === "fail") throw new Error("The preview makes every save fail in this state");
    setCreatedName(draft.name);
  }

  return (
    <SaveBarStrip>
      <div data-created-name={createdName} data-attempted-keys={attemptedKeys.join(" ")}>
        <CreatePage
          key={selection.state}
          backHref="#"
          learnMoreHref={LEARN_MORE_URL}
          fields={scene.fields}
          draft={scene.draft}
          products={scene.products}
          onCreate={create}
          onCreated={(draft) => setCreatedName(draft.name)}
        />
      </div>
    </SaveBarStrip>
  );
}
