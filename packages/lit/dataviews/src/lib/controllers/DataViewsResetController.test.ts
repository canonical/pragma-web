import { createAddressedNavigation } from "@canonical/dataviews-core/testing";
import type { ReactiveController, ReactiveControllerHost } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../testing/index.js";
import DataViewsResetController from "./DataViewsResetController.js";

/** A host that counts the updates it is asked for, connected and drawn once. */
const createHost = () => {
  const controllers: ReactiveController[] = [];
  const host = {
    asked: 0,
    addController: (controller: ReactiveController) => {
      controllers.push(controller);
    },
    removeController: () => undefined,
    requestUpdate: () => {
      host.asked += 1;
    },
    updateComplete: Promise.resolve(true),
    start: () => {
      for (const controller of controllers) controller.hostConnected?.();
      for (const controller of controllers) controller.hostUpdate?.();
    },
  } satisfies ReactiveControllerHost & Record<string, unknown>;
  return host;
};

describe("DataViewsResetController", () => {
  it("is not resettable, and leads nowhere, while there is no store", () => {
    const reset = new DataViewsResetController(createHost(), () => undefined);

    expect(reset.resettable).toBe(false);
    expect(reset.href).toBeNull();
    expect(reset.reset()).toBe(false);
  });

  it("says whether a reset would change anything, and resets", () => {
    const { store } = createStoryProvider();
    const reset = new DataViewsResetController(createHost(), () => store);
    expect(reset.resettable).toBe(false);

    store.query.setSearch("alder");
    expect(reset.resettable).toBe(true);

    expect(reset.reset()).toBe(true);
    expect(store.query.state.get().slice.search).toBeNull();
    expect(reset.resettable).toBe(false);
  });

  it("spells where the reset lands, over an address", () => {
    const { store } = createStoryProvider({
      navigation: createAddressedNavigation(),
    });
    const reset = new DataViewsResetController(
      createHost(),
      () => store,
      () => ({ at: "query" }),
    );
    store.query.setSearch("alder");

    expect(reset.href).toMatch(/^\/machines/);
    expect(reset.href).not.toContain("alder");
  });

  it("updates its host when the reading flips, and not at every change", () => {
    const { store } = createStoryProvider();
    const host = createHost();
    new DataViewsResetController(host, () => store);
    host.start();

    store.query.setSearch("alder");
    expect(host.asked).toBeGreaterThan(0);

    // The host draws what it was asked to: from here the reading stands.
    host.start();
    host.asked = 0;
    store.query.setSearch("alde");
    expect(host.asked).toBe(0);
  });
});
