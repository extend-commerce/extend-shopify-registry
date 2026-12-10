import { describe, expect, it } from "vitest";

import { getDataSettings, getSettingsPageScene } from "./settings-page-sample-data";

describe("getSettingsPageScene", () => {
  it("opens on settings in the data state", () => {
    const scene = getSettingsPageScene("data");

    expect(scene.settings?.businessName).toBe("Northwind Supply");
    expect(scene.shouldSaveFail).toBe(false);
  });

  it("has no settings while loading, and none when they could not load", () => {
    expect(getSettingsPageScene("loading")).toMatchObject({ settings: null, isLoading: true });
    expect(getSettingsPageScene("load-error")).toMatchObject({ settings: null, isLoading: false });
  });

  it("makes every save fail in the save error state only", () => {
    expect(getSettingsPageScene("save-error").shouldSaveFail).toBe(true);
    expect(getSettingsPageScene("worst-case").shouldSaveFail).toBe(false);
  });

  it("breaks the layout on purpose in the worst case: long values, an empty phone and every notification on", () => {
    const settings = getSettingsPageScene("worst-case").settings;

    expect(settings?.businessName.length).toBeGreaterThan(100);
    expect(settings?.phone).toBe("");
    expect(settings?.notificationTypes).toHaveLength(3);
  });

  it("gives the data settings back for the reset action", () => {
    expect(getDataSettings()).toEqual(getSettingsPageScene("data").settings);
  });
});
