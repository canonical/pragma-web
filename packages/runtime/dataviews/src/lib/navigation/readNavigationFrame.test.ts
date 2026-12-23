import { afterEach, describe, expect, it, vi } from "vitest";
import readNavigationFrame from "./readNavigationFrame.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readNavigationFrame", () => {
  it("reads a frame with the Navigation API", () => {
    const frame = { navigation: new EventTarget() };
    vi.stubGlobal("window", frame);
    expect(readNavigationFrame()).toBe(frame);
  });

  it("answers null without a frame, or in one without the API", () => {
    expect(readNavigationFrame()).toBeNull();
    for (const frame of [{}, { navigation: undefined }, { navigation: null }]) {
      vi.stubGlobal("window", frame);
      expect(readNavigationFrame()).toBeNull();
    }
  });
});
