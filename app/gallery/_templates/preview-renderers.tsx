"use client";

import { useState, type ReactNode } from "react";

import { ListPage } from "@/registry/extend-shopify/blocks/list-page/list-page";
import { ListPageTable } from "@/registry/extend-shopify/blocks/list-page-table/list-page-table";
import { SavedViews } from "@/registry/extend-shopify/blocks/list-page/saved-views";
import { type SavedView, type SavedViewParameters } from "@/registry/extend-shopify/blocks/list-page/saved-views-query";

import { useReceivedTableDataset } from "../_lib/use-received-table-dataset";
import { getListPageScene } from "./list-page-sample-data";
import { type PreviewSelection } from "./preview-definitions";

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

// The same table the fill_table tool returns, with the columns and rows pasted in the gallery page.
// It waits for them: they arrive by postMessage, never in the address or from a server.
function PastedTablePreview({ selection }: { selection: PreviewSelection }) {
  const dataset = useReceivedTableDataset();
  if (!dataset) return null;
  return (
    <s-page heading="Your data" inlineSize="large">
      <ListPageTable
        columns={dataset.columns}
        rows={selection.state === "empty" ? [] : dataset.rows}
        resourceName="rows"
        isLoading={selection.state === "loading"}
      />
    </s-page>
  );
}

// Register a template's live preview here, and its states in preview-definitions.ts.
const PREVIEW_RENDERERS: Record<string, (selection: PreviewSelection) => ReactNode> = {
  "list-page": (selection) => <ListPagePreview selection={selection} />,
};

export function TemplatePreview({
  name,
  selection,
  isPasted,
}: {
  name: string;
  selection: PreviewSelection;
  isPasted: boolean;
}) {
  if (isPasted) return <PastedTablePreview selection={selection} />;
  const render = PREVIEW_RENDERERS[name];
  return render ? render(selection) : null;
}
