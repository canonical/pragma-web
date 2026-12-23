import type { ResetConfig } from "@canonical/dataviews-core";
import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
} from "@canonical/dataviews-core/testing";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMemoryViewStore } from "../../../testing/index.js";
import useReset from "./useReset.js";

describe("useReset", () => {
  it("re-renders only when resettable flips", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "a")],
    });
    const { store } = provider;
    let renders = 0;
    const hook = renderHook(() => {
      renders += 1;
      return useReset(store, { at: "preferences.table.t" });
    });
    expect(hook.result.current.resettable).toBe(false);
    const counted = renders;
    // Moves that leave the table's own keys as they were.
    act(() => {
      store.query.setSearch("alder");
      store.selection.set(["m-1"]);
      store.preferences.arrange({ "table.u.hidden": ["status"] });
    });
    expect(renders).toBe(counted);
    act(() => {
      store.preferences.arrange({ "table.t.hidden": ["status"] });
    });
    expect(hook.result.current.resettable).toBe(true);
    expect(renders).toBe(counted + 1);
    act(() => {
      store.preferences.arrange({ "table.t.width.name": 90 });
    });
    expect(renders).toBe(counted + 1);
    act(() => {
      expect(hook.result.current.reset()).toBe(true);
    });
    expect(hook.result.current.resettable).toBe(false);
    expect(renders).toBe(counted + 2);
    expect(store.preferences.state.get().own).toEqual({
      "table.u.hidden": ["status"],
    });
  });

  it("keeps reset stable over an inline config", () => {
    const { provider } = createMachineProvider();
    const { store } = provider;
    const hook = renderHook(
      ({
        at,
      }: {
        readonly at: Extract<
          ResetConfig["at"],
          readonly ["query", ...unknown[]]
        >;
      }) =>
        useReset(store, {
          at,
          to: { query: "status=failed" },
        }),
      {
        initialProps: {
          at: ["query", "preferences.table.a", "preferences.table.b"],
        },
      },
    );
    const { reset } = hook.result.current;
    // The same paths in another order spell the same config.
    hook.rerender({
      at: ["query", "preferences.table.b", "preferences.table.a"],
    });
    expect(hook.result.current.reset).toBe(reset);
    store.preferences.arrange({ "table.a.hidden": ["status"] });
    act(() => {
      expect(hook.result.current.reset()).toBe(true);
    });
    expect(store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(store.preferences.state.get().own).toEqual({});
  });

  it("reads a `to` without a query as the empty query", () => {
    const { provider } = createMachineProvider({
      initialState: { query: "status=failed" },
    });
    const { store } = provider;
    const hook = renderHook(
      ({ to }: { readonly to: { readonly query?: string } }) =>
        useReset(store, { at: "query", to }),
      { initialProps: { to: {} } },
    );
    const { reset } = hook.result.current;
    hook.rerender({ to: { query: "" } });
    expect(hook.result.current.reset).toBe(reset);
    expect(hook.result.current.resettable).toBe(true);
    act(() => {
      expect(hook.result.current.reset()).toBe(true);
    });
    expect(store.query.state.get().slice.filter).toEqual([]);
  });

  it("starts over onto a `to` given without paths", () => {
    const { provider } = createMachineProvider();
    const { store } = provider;
    store.selection.set(["m-1"]);
    const hook = renderHook(() =>
      useReset(store, { to: { query: "status=failed" } }),
    );
    expect(hook.result.current.resettable).toBe(true);
    act(() => {
      expect(hook.result.current.reset()).toBe(true);
    });
    expect(store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(store.selection.state.get().ids.size).toBe(0);
  });

  it("spells href as the landing query only over an href adapter", () => {
    const initialState = { query: "view=v1&status=failed" };
    const views = createMemoryViewStore().store;
    const linked = createMachineProvider({
      navigation: createRecordingNavigation({ href: "/machines?q=alder" })
        .navigation,
      views,
      initialState,
    }).provider;
    expect(renderHook(() => useReset(linked.store)).result.current.href).toBe(
      "/machines?view=v1&status=failed&page=1&size=50",
    );
    expect(
      renderHook(() =>
        useReset(linked.store, { at: "query", to: { query: "q=cedar" } }),
      ).result.current.href,
    ).toBe("/machines?q=cedar&page=1&size=50");
    const memory = createMachineProvider({ views, initialState }).provider;
    expect(
      renderHook(() => useReset(memory.store)).result.current.href,
    ).toBeNull();
  });

  it("redraws href when the adapter's other parameters move", () => {
    const recording = createRecordingNavigation({ href: "/machines?tab=1" });
    const { provider } = createMachineProvider({
      navigation: recording.navigation,
    });
    const hook = renderHook(() => useReset(provider.store));
    expect(hook.result.current.href).toBe("/machines?tab=1&page=1&size=50");
    act(() => {
      recording.move("tab=2");
    });
    expect(hook.result.current.href).toBe("/machines?tab=2&page=1&size=50");
  });

  it("gives a null href where at leaves the query out", () => {
    const { provider } = createMachineProvider({
      navigation: createRecordingNavigation({ href: "/machines?q=alder" })
        .navigation,
    });
    const hook = renderHook(() =>
      useReset(provider.store, {
        at: ["preferences.table.t", "preferences.table.u"],
      }),
    );
    expect(hook.result.current.href).toBeNull();
  });
});
