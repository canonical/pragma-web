import { type ComponentProps, flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import createMachineProvider from "./createMachineProvider.js";
import Root from "./Root.fixtures.svelte";
import Scope from "./Scope.fixtures.svelte";

let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
});
const show = (props: ComponentProps<typeof Root>) => {
  document.body.innerHTML = "";
  app = mount(Root, { target: document.body, props });
  flushSync();
};
const read = (selector: string, at = 0) =>
  document.querySelectorAll(selector)[at]?.textContent;
const type = (at: number, text: string) => {
  const input = document.querySelectorAll("input")[at];
  if (!input) throw new Error("no input");
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};

describe("the scope", () => {
  it("binds a filter's input, through the core's own edit", () => {
    const warn = vi.spyOn(console, "warn");
    const provider = createMachineProvider("size=10");
    show({ provider });
    type(0, "node-0");
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "name", operator: "contains", operands: ["node-0"] },
    ]);
    expect(read("[data-feedback]")).toBe("applied");
    provider.store.query.clear(["filter"]);
    flushSync();
    expect(document.querySelector("input")?.value).toBe("");
    expect(warn.mock.calls).toEqual([]);
    warn.mockRestore();
  });

  it("runs a reader again on every move of its channel, unless derived", () => {
    const provider = createMachineProvider("size=10");
    const runs: Record<string, number> = {};
    show({ provider, runs });
    for (const page of [2, 3, 4]) {
      provider.store.query.navigateWindow({ page, size: 10, cursor: null });
      flushSync();
    }
    expect(runs).toEqual({ getter: 4, derived: 1, useDataViewsValue: 1 });
  });

  it("freezes what is destructured, unless through $derived", () => {
    const provider = createMachineProvider("size=10");
    show({ provider });
    provider.store.query.navigateWindow({ page: 2, size: 10, cursor: null });
    provider.store.visit.selection.add(["m-1"]);
    flushSync();
    expect(read("[data-frozen]")).toBe("1");
    expect(read("[data-live]")).toBe("2 1");
  });

  it("follows a replaced provider, and lets the first one go", () => {
    const first = createMachineProvider("size=10");
    const second = createMachineProvider("size=10&page=3");
    let shown = $state.raw(first);
    show({
      get provider() {
        return shown;
      },
    });
    shown = second;
    flushSync();
    expect(read("[data-live]")).toBe("3 0");
    type(0, "node");
    expect(second.store.query.state.get().slice.filter).toHaveLength(1);
    expect(first.store.query.state.get().slice.filter).toEqual([]);
  });

  it("reads the nearest of two roots", () => {
    const provider = createMachineProvider("size=10");
    show({ provider, inner: createMachineProvider("size=10&page=2") });
    expect(read("[data-live]", 0)).toBe("1 0");
    expect(read("[data-live]", 1)).toBe("2 0");
    type(1, "x");
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
  });

  it("refuses a provider kept in deep state, which Svelte wraps", () => {
    const provider = $state(createMachineProvider());
    expect(() => show({ provider })).toThrow();
  });

  it("names itself outside a root", () => {
    expect(() =>
      mount(Scope, { target: document.body, props: { runs: {} } }),
    ).toThrow("getDataViews must be used inside a DataViews root");
  });
});
