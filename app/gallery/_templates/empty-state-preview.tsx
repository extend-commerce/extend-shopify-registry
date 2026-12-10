"use client";

import { NoMatchesPage, NothingYetPage, SetupNeededPage } from "@/registry/extend-shopify/blocks/empty-state/empty-state-pages";

import { installAppBridgeStandIn } from "../_lib/app-bridge-stand-in";
import { AppliedControls } from "./empty-state-applied-controls";
import { getEmptyStateScene, PRICE_LIST_COLUMNS } from "./empty-state-sample-data";
import { type PreviewSelection } from "./preview-definitions";

const LEARN_MORE_URL = "https://help.shopify.com";

// The preview plays toasts, so the global `shopify` must exist before the page renders.
installAppBridgeStandIn();

// Each action is the app's. The preview has no backend, so it says what the app would do.
function announce(action: string): void {
  shopify.toast.show(`Preview only: your app ${action} here`);
}

export function EmptyStatePreview({ selection }: { selection: PreviewSelection }) {
  const scene = getEmptyStateScene(selection.state);

  if (scene.kind === "setup-needed") {
    return <SetupNeededPage feature={scene.feature} learnMoreHref={LEARN_MORE_URL} onSetUp={() => announce("starts setup")} />;
  }
  if (scene.kind === "no-matches") {
    return (
      <NoMatchesPage
        resource={scene.resource}
        columns={PRICE_LIST_COLUMNS}
        isSearchOnly={scene.isSearchOnly}
        filterControls={<AppliedControls searchTerm={scene.searchTerm} filterLabels={scene.filterLabels} />}
        onClear={() => announce(scene.isSearchOnly ? "clears the search" : "clears the filters")}
      />
    );
  }
  return (
    <NothingYetPage
      resource={scene.resource}
      learnMoreHref={LEARN_MORE_URL}
      onCreate={() => announce("opens its create flow")}
    />
  );
}
