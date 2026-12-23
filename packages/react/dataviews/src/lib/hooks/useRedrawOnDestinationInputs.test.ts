import { createMemoryNavigation } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useRedrawOnDestinationInputs from "./useRedrawOnDestinationInputs.js";

describe("useRedrawOnDestinationInputs", () => {
  it("redraws when the open view or the location moves, and not for a notification that moves neither", () => {
    const navigation = createMemoryNavigation();
    const { provider } = createMachineProvider({ navigation });
    let renders = 0;
    renderHook(() => {
      renders += 1;
      useRedrawOnDestinationInputs(provider);
    });
    const drawn = renders;
    const host = readProviderHost(provider);
    const { slice, window } = provider.store.query.state.get();
    act(() => {
      host.adopt({ slice, window }, "view", "v1");
    });
    expect(renders).toBe(drawn + 1);
    act(() => {
      navigation.navigate(new URLSearchParams("tab=history"), {
        history: "replace",
        keepsQuery: false,
      });
    });
    expect(renders).toBe(drawn + 2);
    act(() => {
      navigation.navigate(new URLSearchParams("tab=history"), {
        history: "replace",
        keepsQuery: false,
      });
    });
    expect(renders).toBe(drawn + 2);
  });

  it("redraws for the open view alone without a location", () => {
    const { provider } = createMachineProvider();
    let renders = 0;
    renderHook(() => {
      renders += 1;
      useRedrawOnDestinationInputs(provider);
    });
    const drawn = renders;
    const { slice, window } = provider.store.query.state.get();
    act(() => {
      readProviderHost(provider).adopt({ slice, window }, "view", "v1");
    });
    expect(renders).toBe(drawn + 1);
  });
});
