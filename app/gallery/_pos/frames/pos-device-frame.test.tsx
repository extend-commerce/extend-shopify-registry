import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { computeFrameScale, describeCalibration, PosDeviceFrame } from "./pos-device-frame";
import { parsePosDevice, readDeviceSize } from "./pos-device";

describe("the device frame", () => {
  it("says the preview is approximate and that no device has calibrated it", () => {
    const markup = renderToStaticMarkup(<PosDeviceFrame device="ipad" mode="dark" src="/preview" title="Preview" />);
    expect(markup).toContain("Approximate preview, not the POS app");
    expect(markup).toContain("Calibrated against a device: no");
  });

  it("is the logical size of each device", () => {
    expect(readDeviceSize("ipad")).toEqual({ width: 1080, height: 810 });
    expect(readDeviceSize("iphone")).toEqual({ width: 393, height: 852 });
    expect(renderToStaticMarkup(<PosDeviceFrame device="iphone" mode="dark" src="/preview" title="Preview" />)).toContain('data-screen-width="393"');
  });

  it("names the device once it has been calibrated", () => {
    expect(describeCalibration({ device: "iPad Pro 11" })).toBe("Calibrated against a device: iPad Pro 11");
  });
});

describe("computeFrameScale", () => {
  it("shrinks a frame to the width the page has and never enlarges it", () => {
    expect(computeFrameScale(600, 1200)).toBe(0.5);
    expect(computeFrameScale(2000, 1200)).toBe(1);
    expect(computeFrameScale(0, 1200)).toBe(1);
  });
});

describe("parsePosDevice", () => {
  it("reads iphone and falls back to the iPad", () => {
    expect(parsePosDevice("iphone")).toBe("iphone");
    expect(parsePosDevice("tablet")).toBe("ipad");
    expect(parsePosDevice(undefined)).toBe("ipad");
  });
});
