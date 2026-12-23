import { describe, expect, it } from "vitest";
import readColumnRegistry from "./readColumnRegistry.js";

describe("readColumnRegistry", () => {
  it("reads one weak registry, keyed by the list itself", () => {
    const registry = readColumnRegistry();
    expect(registry).toBeInstanceOf(WeakMap);
    expect(readColumnRegistry()).toBe(registry);
    expect(registry.has([])).toBe(false);
  });
});
