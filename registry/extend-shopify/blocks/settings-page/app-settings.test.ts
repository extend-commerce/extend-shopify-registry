import { describe, expect, it } from "vitest";

import { validateAppSettings, type AppSettings } from "./app-settings";

const VALID: AppSettings = {
  businessName: "Northwind Supply",
  contactEmail: "orders@example.com",
  phone: "",
  defaultCurrency: "USD",
  notificationFrequency: "immediately",
  notificationTypes: [],
};

describe("validateAppSettings", () => {
  it("accepts settings with a business name and a contact email, and no phone", () => {
    expect(validateAppSettings(VALID)).toEqual({});
  });

  it("asks for a business name when it is empty or only spaces", () => {
    expect(validateAppSettings({ ...VALID, businessName: "  " }).businessName).toBe("Enter a business name");
  });

  it("asks for a contact email when it is empty", () => {
    expect(validateAppSettings({ ...VALID, contactEmail: "" }).contactEmail).toBe("Enter a contact email");
  });

  it.each(["orders", "orders@", "orders@example", "or ders@example.com"])("rejects %j as an email address", (contactEmail) => {
    expect(validateAppSettings({ ...VALID, contactEmail }).contactEmail).toBe(
      "Enter an email address, like name@example.com",
    );
  });
});
