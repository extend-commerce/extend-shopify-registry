"use client";

import { useState, type ReactNode } from "react";

import { ListPage } from "@/registry/extend-shopify/blocks/list-page/list-page";
import { SavedViews } from "@/registry/extend-shopify/blocks/list-page/saved-views";
import { type SavedView, type SavedViewParameters } from "@/registry/extend-shopify/blocks/list-page/saved-views-query";

import { DetailPagePreview } from "./detail-page-preview";
import { getListPageScene } from "./list-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";
import { SettingsPagePreview } from "./settings-page-preview";

const LEARN_MORE_URL = "https://help.shopify.com";

const DEMO_VIEWS: SavedView[] = [
  {
    id: "demo-view-drafts",
    name: "Draft price lists",
    parameters: { search: "", statuses: ["draft"], currencies: [], sort: "updated-desc" },
  },
  {
    id: "demo-view-euro",
    name: "Euro price lists",
    parameters: { search: "", statuses: [], currencies: ["EUR"], sort: "name-asc" },
  },
];

function ListPagePreview({ selection }: { selection: PreviewSelection }) {
  const scene = getListPageScene(selection.state);
  const [views, setViews] = useState(DEMO_VIEWS);

  // A real app saves the view on its backend. The gallery keeps it in memory so the preview works.
  async function createView(name: string, parameters: SavedViewParameters): Promise<void> {
    setViews((current) => [...current, { id: `demo-view-${current.length + 1}`, name, parameters }]);
  }

  return (
    <ListPage
      priceLists={scene.priceLists}
      isLoading={scene.isLoading}
      initialQuery={scene.initialQuery}
      learnMoreHref={LEARN_MORE_URL}
      renderViewControls={
        selection.options.views === "on"
          ? (controls) => <SavedViews {...controls} views={views} onCreateView={createView} />
          : undefined
      }
    />
  );
}

// Register a template's live preview here, and its states in preview-definitions.ts.
const PREVIEW_RENDERERS: Record<string, (selection: PreviewSelection) => ReactNode> = {
  "list-page": (selection) => <ListPagePreview selection={selection} />,
  "detail-page": (selection) => <DetailPagePreview selection={selection} />,
  "settings-page": (selection) => <SettingsPagePreview selection={selection} />,
};

export function TemplatePreview({ name, selection }: { name: string; selection: PreviewSelection }) {
  const render = PREVIEW_RENDERERS[name];
  return render ? render(selection) : null;
}
