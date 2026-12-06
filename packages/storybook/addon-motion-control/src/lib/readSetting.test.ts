import { describe, expect, it } from "vitest";
import readSetting from "./readSetting.js";

describe("readSetting", () => {
  it("reads on as true and off as false", () => {
    expect(readSetting("on")).toBe(true);
    expect(readSetting("off")).toBe(false);
  });
  it("leaves the default, and anything else, to the scene", () => {
    expect(readSetting("default")).toBeUndefined();
    expect(readSetting(undefined)).toBeUndefined();
    expect(readSetting(1)).toBeUndefined();
  });
});
