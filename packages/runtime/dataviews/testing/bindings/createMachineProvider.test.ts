import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  createMemoryNavigation,
  declareCapabilities,
} from "../../src/lib/index.js";
import buildStoredView from "../buildStoredView.js";
import createStandInPersistor from "../createStandInPersistor.js";
import createStandInViewStore from "../createStandInViewStore.js";
import waitForState from "../waitForState.js";
import buildMachine from "./buildMachine.js";
import createMachineProvider from "./createMachineProvider.js";
import { MACHINE_CAPABILITIES, machines } from "./machines.js";

describe("createMachineProvider", () => {
  it("answers every request at once with the rows given", () => {
    const { provider, collection } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    expect(collection).toBe(machines);
    expect(provider.capabilities).toEqual(MACHINE_CAPABILITIES);
    onTestFinished(provider.observe());
    expect(provider.store.answer.state.get().rows.ids).toEqual(["m-1"]);
  });

  it("leaves the answer to the test without rows", () => {
    const { provider, source } = createMachineProvider();
    onTestFinished(provider.observe());
    expect(source.calls).toHaveLength(1);
    expect(provider.store.answer.state.get().rows.ids).toEqual([]);
  });

  it("takes a navigation adapter, a view store and an initial state", () => {
    const { provider } = createMachineProvider({
      navigation: createMemoryNavigation({ params: "status=failed" }),
      views: createStandInViewStore(),
      initialState: { query: "status=running" },
    });
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
  });

  it("runs actions through the source's runAction, and none without it", async () => {
    const runAction = vi.fn(async () => []);
    const { provider } = createMachineProvider({
      capabilities: declareCapabilities(machines, {
        actions: { stop: { targets: "explicit", limit: null } },
      }),
      runAction,
    });
    await provider.runAction?.({ action: "stop", targets: ["m-1"] });
    expect(runAction).toHaveBeenCalledOnce();
    expect(createMachineProvider().provider.runAction).toBeNull();
  });

  it("writes a preference change to the persistor", () => {
    const patchPresentation = vi.fn(async () => ({ status: "saved" as const }));
    const { provider } = createMachineProvider({
      persistor: createStandInPersistor({ patchPresentation }),
    });
    const release = provider.observe();
    provider.store.preferences.arrange({ "table.t.hidden": ["cores"] });
    release();
    expect(patchPresentation).toHaveBeenCalledWith("default", {
      "table.t.hidden": ["cores"],
    });
  });

  it("lists the views of the view store", async () => {
    const view = buildStoredView({ query: "status=failed" });
    const { provider } = createMachineProvider({
      views: createStandInViewStore({
        list: async () => ({ views: [view], unreadable: [] }),
      }),
    });
    onTestFinished(provider.observe());
    const views = provider.views?.state;
    if (views === undefined) {
      throw new Error("the provider was given views");
    }
    await waitForState(
      views.subscribe,
      () => views.get().views.length === 1,
      "the views listed",
    );
    expect(views.get().views.map(({ id }) => id)).toEqual([view.id]);
  });
});
