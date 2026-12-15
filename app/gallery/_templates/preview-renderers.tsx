"use client";

import { useState, type ReactNode } from "react";

import { ListPage } from "@/registry/extend-shopify/blocks/list-page/list-page";
import { createDefaultQuery, type ListQuery } from "@/registry/extend-shopify/blocks/list-page/list-page-query";
import { PRICE_LIST_BULK_ACTIONS, PRICE_LIST_CONFIG } from "@/registry/extend-shopify/blocks/list-page/price-list";
import { SavedViews } from "@/registry/extend-shopify/blocks/list-page/saved-views";
import { readCellValue, type TableRow } from "@/registry/extend-shopify/blocks/list-page/table-columns";
import { type SavedView, type SavedViewParameters } from "@/registry/extend-shopify/blocks/list-page/saved-views-query";

import { CreatePagePreview } from "./create-page-preview";
import { DetailPagePreview } from "./detail-page-preview";
import { ImportPagePreview } from "./import-page-preview";
import { EmptyStatePreview } from "./empty-state-preview";
import { type TableDataset } from "../_lib/table-data-messages";
import { useReceivedTableDataset } from "../_lib/use-received-table-dataset";
import { findNoMatchesQuery } from "./no-matches-query";
import { getListPageScene } from "./list-page-sample-data";
import { HomePagePreview } from "./home-page-preview";
import { OnboardingPreview } from "./onboarding-preview";
import { type PreviewSelection } from "./preview-definitions";
import { ReportPagePreview } from "./report-page-preview";
import { SettingsPagePreview } from "./settings-page-preview";

const LEARN_MORE_URL = "https://help.shopify.com";

// A real app points this at the row's detail page. A hash keeps the preview frame where it is.
function getPreviewRowHref(row: TableRow): string {
  return `#${String(readCellValue(row, "id") ?? "row")}`;
}

const DEMO_VIEWS: SavedView[] = [
  {
    id: "demo-view-drafts",
    name: "Draft price lists",
    parameters: { search: "", filters: { status: ["draft"] }, sort: "updated-desc" },
  },
  {
    id: "demo-view-euro",
    name: "Euro price lists",
    parameters: { search: "", filters: { currency: ["EUR"] }, sort: "name-asc" },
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
      config={PRICE_LIST_CONFIG}
      rows={scene.priceLists}
      isLoading={scene.isLoading}
      initialQuery={scene.initialQuery}
      learnMoreHref={LEARN_MORE_URL}
      bulkActions={PRICE_LIST_BULK_ACTIONS}
      getRowHref={getPreviewRowHref}
      renderViewControls={
        selection.options.views === "on"
          ? (controls) => <SavedViews {...controls} views={views} onCreateView={createView} />
          : undefined
      }
    />
  );
}

const PASTED_BULK_ACTIONS = [{ id: "delete", label: "Delete", isDestructive: true }];

function getPastedScene(state: string, dataset: TableDataset): { rows: TableDataset["rows"]; isLoading: boolean; initialQuery: ListQuery } {
  const defaultQuery = createDefaultQuery(dataset.config);
  if (state === "loading") return { rows: [], isLoading: true, initialQuery: defaultQuery };
  if (state === "empty") return { rows: [], isLoading: false, initialQuery: defaultQuery };
  const initialQuery = state === "no-matches" ? (findNoMatchesQuery(dataset.config, dataset.rows) ?? defaultQuery) : defaultQuery;
  return { rows: dataset.rows, isLoading: false, initialQuery };
}

// The same page the fill_table tool returns, with the config and rows pasted in the gallery page.
// It waits for them: they arrive by postMessage, never in the address or from a server. A new config
// starts the page fresh, so no old filter or sort outlives the column it was for. New rows keep the query.
function PastedListPagePreview({ selection }: { selection: PreviewSelection }) {
  const received = useReceivedTableDataset();
  if (!received) return null;
  const scene = getPastedScene(selection.state, received);
  return (
    <ListPage
      key={JSON.stringify(received.config)}
      config={received.config}
      rows={scene.rows}
      isLoading={scene.isLoading}
      initialQuery={scene.initialQuery}
      bulkActions={PASTED_BULK_ACTIONS}
      getRowHref={getPreviewRowHref}
    />
  );
}

// Register a template's live preview here, and its states in preview-definitions.ts.
const PREVIEW_RENDERERS: Record<string, (selection: PreviewSelection) => ReactNode> = {
  "list-page": (selection) => <ListPagePreview selection={selection} />,
  "detail-page": (selection) => <DetailPagePreview selection={selection} />,
  "settings-page": (selection) => <SettingsPagePreview selection={selection} />,
  "empty-state": (selection) => <EmptyStatePreview selection={selection} />,
  onboarding: (selection) => <OnboardingPreview selection={selection} />,
  "home-page": (selection) => <HomePagePreview selection={selection} />,
  "create-page": (selection) => <CreatePagePreview selection={selection} />,
  "import-page": (selection) => <ImportPagePreview selection={selection} />,
  "report-page": (selection) => <ReportPagePreview selection={selection} />,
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
  if (isPasted) return <PastedListPagePreview selection={selection} />;
  const render = PREVIEW_RENDERERS[name];
  return render ? render(selection) : null;
}
