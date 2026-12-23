import { describe, expect, it } from "vitest";
import readProviderRegistry from "./readProviderRegistry.js";
import readStoreRegistry from "./readStoreRegistry.js";

describe("readStoreRegistry", () => {
  it("reads one weak registry, apart from the providers'", () => {
    const registry = readStoreRegistry();
    expect(registry).toBeInstanceOf(WeakMap);
    expect(readStoreRegistry()).toBe(registry);
    expect(registry).not.toBe(readProviderRegistry());
  });
});
