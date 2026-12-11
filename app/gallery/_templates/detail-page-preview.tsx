"use client";

import { useState } from "react";

import { DetailPage } from "@/registry/extend-shopify/blocks/detail-page/detail-page";
import {
  type PriceListDetail,
  type PriceListFields,
} from "@/registry/extend-shopify/blocks/detail-page/price-list-detail";

import { SaveBarStrip } from "../_components/save-bar-strip";
import { installAppBridgeStandIn } from "../_lib/app-bridge-stand-in";
import { getDetailPageScene, makeNewCustomer } from "./detail-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";

const LEARN_MORE_URL = "https://help.shopify.com";
const RETRY_LOAD_DELAY_MS = 600;
const SAVE_DELAY_MS = 500;

// Templates read the global `shopify`, so it must exist before the page renders.
installAppBridgeStandIn();

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function DetailPagePreview({ selection }: { selection: PreviewSelection }) {
  const scene = getDetailPageScene(selection.state);
  const [priceList, setPriceList] = useState<PriceListDetail | null>(scene.priceList);
  const [isLoading, setIsLoading] = useState(scene.isLoading);

  // A real app saves on its backend. The preview keeps the record in memory so the summary updates.
  async function save(fields: PriceListFields): Promise<void> {
    await wait(SAVE_DELAY_MS);
    if (scene.shouldSaveFail) throw new Error("The preview makes every save fail in this state");
    setPriceList((current) => (current ? { ...current, fields, updatedAt: new Date().toISOString() } : current));
  }

  // Retry loads the price list from the data scene, as a successful request would.
  async function retryLoad(): Promise<void> {
    setIsLoading(true);
    await wait(RETRY_LOAD_DELAY_MS);
    setPriceList(getDetailPageScene("data").priceList);
    setIsLoading(false);
  }

  return (
    <SaveBarStrip>
      <DetailPage
        priceList={priceList}
        isLoading={isLoading}
        backHref="#"
        learnMoreHref={LEARN_MORE_URL}
        onSave={save}
        onRetryLoad={retryLoad}
        onDuplicate={() => shopify.toast.show("Price list duplicated")}
        onDelete={() => shopify.toast.show("Price list deleted")}
        onAddCustomers={() =>
          setPriceList((current) =>
            current ? { ...current, customers: [makeNewCustomer(current.customers.length), ...current.customers] } : current,
          )
        }
        onRemoveCustomer={(customerId) =>
          setPriceList((current) =>
            current ? { ...current, customers: current.customers.filter((customer) => customer.id !== customerId) } : current,
          )
        }
      />
    </SaveBarStrip>
  );
}
