import { describe, expect, it } from "vitest";
import readSavedViewsRegistry from "./readSavedViewsRegistry.js";

describe("readSavedViewsRegistry", () => {
  it("reads one weak registry, keyed by object", () => {
    const registry = readSavedViewsRegistry();
    expect(registry).toBeInstanceOf(WeakMap);
    expect(readSavedViewsRegistry()).toBe(registry);
    expect(registry.has({})).toBe(false);
  });
});
