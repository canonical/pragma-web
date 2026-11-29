/**
 * The applied sort terms of a provider's state, held at one reference while
 * they read the same, so a result landing, a search or a new state with an
 * equal ordering re-renders nothing that lists them.
 */

import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { buildPage } from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildMachine, renderInRoot } from "../../../../../testing/index.js";
import useAppliedSort from "./useAppliedSort.js";

/** A root over the machine provider, and a hook reading its sort through it. */
const mount = (navigation?: NavigationAdapter) =>
  renderInRoot(
    "SortPanel",
    (provider) => useAppliedSort(provider),
    navigation === undefined ? {} : { navigation },
  );

describe("useAppliedSort", () => {
  it("returns the applied terms", () => {
    const { provider, hook } = mount();
    expect(hook.result.current).toEqual([]);
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    expect(hook.result.current).toEqual([{ field: "name", direction: "asc" }]);
  });

  it("keeps the terms' reference when a result lands or the search changes", () => {
    const { provider, source, hook, readRenders } = mount();
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    const terms = hook.result.current;
    const renders = readRenders();
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: buildPage([buildMachine("m1", "a")]),
      });
    });
    act(() => {
      provider.store.query.setSearch("alpha");
    });
    expect(hook.result.current).toBe(terms);
    expect(readRenders()).toBe(renders);
  });

  it("keeps the terms' reference when a new state carries an equal ordering", () => {
    const navigation = createMemoryNavigation();
    const { provider, hook, readRenders } = mount(navigation);
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    const terms = hook.result.current;
    const renders = readRenders();
    // The location moves to a new search under the same ordering: the
    // provider reads the query back from it, with a new array of equal terms.
    const moved = navigation.read();
    moved.set("q", "beta");
    act(() => {
      navigation.navigate(moved, { history: "replace" });
    });
    expect(provider.store.query.state.get().slice.search).toBe("beta");
    expect(provider.store.query.state.get().slice.sort).not.toBe(terms);
    expect(hook.result.current).toBe(terms);
    expect(readRenders()).toBe(renders);
  });

  it("re-renders nothing when the same sort is set again", () => {
    const { provider, hook, readRenders } = mount();
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    const terms = hook.result.current;
    const renders = readRenders();
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    expect(hook.result.current).toBe(terms);
    expect(readRenders()).toBe(renders);
  });

  it("returns the new terms when the sort changes", () => {
    const { provider, hook } = mount();
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "asc" }]);
    });
    const terms = hook.result.current;
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "desc" }]);
    });
    expect(hook.result.current).not.toBe(terms);
    expect(hook.result.current).toEqual([{ field: "name", direction: "desc" }]);
  });
});
