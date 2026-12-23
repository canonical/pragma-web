import type { PredicateOperand } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  createMachineProvider,
  type MachineFixture,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { findFilterHandle } from "../common/utils/index.js";
import DataViews from "../Provider.js";
import useDataViews from "./useDataViews.js";
import useDataViewsRoot from "./useDataViewsRoot.js";
import useFilterHandle from "./useFilterHandle.js";

/** The hook over the root's handle for one field and operator, counting renders. */
const mountHandle = <TApplied,>(field: string, operator: "gte" | "isAny") => {
  const fixture = createMachineProvider();
  let renders = 0;
  const hook = renderHook(
    () => {
      renders += 1;
      const { filters } = useDataViewsRoot("useFilterHandle test");
      return useFilterHandle(
        findFilterHandle<TApplied>(filters, field, operator),
      );
    },
    {
      wrapper: ({ children }) => (
        <DataViews provider={fixture.provider}>{children}</DataViews>
      ),
    },
  );
  return { ...fixture, hook, readRenders: () => renders };
};

/** A wrapper for renderHook, over one root. */
const withRoot =
  ({ provider }: MachineFixture) =>
  ({ children }: { children: ReactNode }) => (
    <DataViews provider={provider}>{children}</DataViews>
  );

describe("useFilterHandle", () => {
  it("reads the handle's input, applied value and feedback", () => {
    const { hook } = mountHandle<number>("cores", "gte");
    expect(hook.result.current.input).toBe("");
    expect(hook.result.current.applied).toEqual({ kind: "empty" });
    expect(hook.result.current.feedback).toEqual({ status: "none" });
  });

  it("follows an edit routed through the record", () => {
    const { provider, hook } = mountHandle<number>("cores", "gte");
    act(() => {
      hook.result.current.edit("4");
    });
    expect(hook.result.current.input).toBe("4");
    expect(hook.result.current.applied).toEqual({ kind: "value", value: 4 });
    expect(hook.result.current.feedback).toEqual({ status: "applied" });
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "cores", operator: "gte", operands: [4] },
    ]);
    act(() => {
      hook.result.current.clear();
    });
    expect(hook.result.current.applied).toEqual({ kind: "empty" });
  });

  it("sets an applied value", () => {
    const { hook } = mountHandle<ReadonlySet<PredicateOperand>>(
      "status",
      "isAny",
    );
    act(() => {
      hook.result.current.set(["failed"]);
    });
    expect(hook.result.current.applied).toEqual({
      kind: "value",
      value: new Set(["failed"]),
    });
  });

  it("holds one result while nothing of its own moves", () => {
    const { hook, readRenders } = mountHandle<number>("cores", "gte");
    const first = hook.result.current;
    const before = readRenders();
    hook.rerender();
    expect(hook.result.current).toBe(first);
    expect(readRenders()).toBe(before + 1);
  });

  it("shows invalid feedback and retains the predicate", () => {
    const machineProvider = createMachineProvider();
    const { provider } = machineProvider;
    const { result } = renderHook(
      () => useFilterHandle(useDataViews(machines).filters.cores.gte),
      { wrapper: withRoot(machineProvider) },
    );
    act(() => {
      result.current.edit("4");
    });
    act(() => {
      result.current.edit("four");
    });
    expect(result.current.input).toBe("four");
    expect(result.current.feedback).toEqual({
      status: "invalid",
      reason: "not a number",
      retainsPredicate: true,
    });
    expect(result.current.applied).toEqual({ kind: "value", value: 4 });
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "cores", operator: "gte", operands: [4] },
    ]);
  });

  it("sets multi-value operands through the binding", () => {
    const machineProvider = createMachineProvider();
    const { provider } = machineProvider;
    const { result } = renderHook(
      () => useFilterHandle(useDataViews(machines).filters.status.isAny),
      { wrapper: withRoot(machineProvider) },
    );
    act(() => {
      result.current.set(["failed", "running"]);
    });
    expect(result.current.applied).toEqual({
      kind: "value",
      value: new Set(["failed", "running"]),
    });
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed", "running"] },
    ]);
  });

  it("re-binds when the address changes", () => {
    const machineProvider = createMachineProvider();
    const { result, rerender } = renderHook(
      ({ bound }: { bound: "gte" | "lte" }) =>
        useFilterHandle(useDataViews(machines).filters.cores[bound]),
      {
        initialProps: { bound: "gte" },
        wrapper: withRoot(machineProvider),
      },
    );
    act(() => {
      result.current.edit("4");
    });
    expect(result.current.applied).toEqual({ kind: "value", value: 4 });
    rerender({ bound: "lte" });
    expect(result.current.input).toBe("");
    expect(result.current.applied).toEqual({ kind: "empty" });
    rerender({ bound: "gte" });
    expect(result.current.input).toBe("4");
  });

  it("follows the query when it moves under the record", () => {
    const machineProvider = createMachineProvider();
    const { provider } = machineProvider;
    const { result } = renderHook(
      () => useFilterHandle(useDataViews(machines).filters.cores.gte),
      { wrapper: withRoot(machineProvider) },
    );
    act(() => {
      readProviderHost(provider).setPredicate({
        field: "cores",
        operator: "gte",
        operands: [16],
      });
    });
    // Adopted, not edited: the input shows it and the feedback says nothing.
    expect(result.current.input).toBe("16");
    expect(result.current.applied).toEqual({ kind: "value", value: 16 });
    expect(result.current.feedback).toEqual({ status: "none" });
  });

  it("re-renders only when its own filter publishes", () => {
    const machineProvider = createMachineProvider();
    const { provider } = machineProvider;
    let renders = 0;
    const { result } = renderHook(
      () => {
        renders += 1;
        return useFilterHandle(useDataViews(machines).filters.cores.gte);
      },
      { wrapper: withRoot(machineProvider) },
    );
    const mounted = renders;
    // Another filter, the search and the selection move; this one does not.
    act(() => {
      readProviderHost(provider).setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
      provider.store.query.setSearch("alpha");
      provider.store.selection.add(["m1"]);
    });
    expect(renders).toBe(mounted);
    act(() => {
      result.current.edit("8");
    });
    expect(renders).toBe(mounted + 1);
  });
});
