import { describe, expect, it } from "vitest";
import DataTableSettingsMenu from "../DataTableSettingsMenu.js";
import isSettingsMenu from "./isSettingsMenu.js";

describe("isSettingsMenu", () => {
  it("knows the menu given directly", () => {
    expect(isSettingsMenu(<DataTableSettingsMenu />)).toBe(true);
  });

  it("knows no other settings, a wrapper of the menu among them", () => {
    const Wrapped = () => <DataTableSettingsMenu />;
    expect(isSettingsMenu(<Wrapped />)).toBe(false);
    expect(isSettingsMenu(<span>Arrange</span>)).toBe(false);
  });
});
