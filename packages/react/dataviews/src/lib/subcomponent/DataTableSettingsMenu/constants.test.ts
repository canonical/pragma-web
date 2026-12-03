import { describe, expect, it } from "vitest";
import { SETTINGS_MENU_MARK } from "./constants.js";

describe("DataTableSettingsMenu constants", () => {
  it("marks the menu with a symbol of its own", () => {
    expect(typeof SETTINGS_MENU_MARK).toBe("symbol");
  });
});
