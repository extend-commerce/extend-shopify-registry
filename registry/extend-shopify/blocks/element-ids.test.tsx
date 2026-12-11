// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDetailPageScene } from "@/app/gallery/_templates/detail-page-sample-data";
import { getDataSettings } from "@/app/gallery/_templates/settings-page-sample-data";

import { DetailPage } from "./detail-page/detail-page";
import { SavedViews } from "./list-page/saved-views";
import { PRICE_LIST_CONFIG } from "./list-page/price-list";
import { createDefaultQuery } from "./list-page/list-page-query";
import { SettingsPage } from "./settings-page/settings-page";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("shopify", { saveBar: { show: vi.fn(() => Promise.resolve()), hide: vi.fn(() => Promise.resolve()) } });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function expectDistinctIds(): void {
  const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
  expect(ids.length).toBeGreaterThanOrEqual(2);
  expect(new Set(ids).size).toBe(ids.length);
}

function expectEveryReferenceToPointAtAnId(attribute: string): void {
  const references = [...container.querySelectorAll(`[${attribute}]`)].map((element) => element.getAttribute(attribute));
  expect(references.length).toBeGreaterThan(0);
  for (const reference of references) expect(container.querySelector(`[id="${reference}"]`)).not.toBeNull();
}

describe("block element ids", () => {
  it("keeps two detail pages on one page apart", () => {
    const { priceList } = getDetailPageScene("data");
    act(() => {
      root.render(
        <>
          <DetailPage priceList={priceList} backHref="/a" onSave={vi.fn()} />
          <DetailPage priceList={priceList} backHref="/b" onSave={vi.fn()} />
        </>,
      );
    });

    expectDistinctIds();
    expectEveryReferenceToPointAtAnId("commandfor");
  });

  it("keeps two settings pages on one page apart", () => {
    act(() => {
      root.render(
        <>
          <SettingsPage settings={getDataSettings()} learnMoreHref="/help" onSave={vi.fn()} />
          <SettingsPage settings={getDataSettings()} learnMoreHref="/help" onSave={vi.fn()} />
        </>,
      );
    });

    expectDistinctIds();
    expectEveryReferenceToPointAtAnId("commandfor");
    expectEveryReferenceToPointAtAnId("interestfor");
  });

  it("keeps two saved view controls on one page apart", () => {
    const query = { ...createDefaultQuery(PRICE_LIST_CONFIG), search: "wholesale" };
    const controls = { config: PRICE_LIST_CONFIG, query, replaceQuery: vi.fn(), views: [], onCreateView: vi.fn() };
    act(() => {
      root.render(
        <>
          <SavedViews {...controls} />
          <SavedViews {...controls} />
        </>,
      );
    });

    expectDistinctIds();
    expectEveryReferenceToPointAtAnId("commandfor");
  });
});
