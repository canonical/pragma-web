import {
  createEmptySource,
  createStandInViewStore,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it, vi } from "vitest";
import createStoryProvider from "./createStoryProvider.js";

describe("createStoryProvider", () => {
  it("builds a provider over the machine collection, on the query given", () => {
    const provider = createStoryProvider({ query: "status=failed&size=5" });

    expect(provider.collection).toBe(machineCollection);
    expect(provider.store.query.state.get().window.size).toBe(5);
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
  });

  it("reads the source given, and issues its commands once it is built", () => {
    const prepare = vi.fn();
    const source = vi.fn(createEmptySource);

    const provider = createStoryProvider({ source, prepare });

    expect(source).toHaveBeenCalledTimes(1);
    expect(prepare).toHaveBeenCalledWith(provider);
  });

  it("has saved views only over the store given for them", () => {
    expect(createStoryProvider().views).toBeNull();
    expect(
      createStoryProvider({ views: createStandInViewStore() }).views,
    ).not.toBeNull();
  });
});
