import { createMemoryNavigation } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { describe, expect, it, vi } from "vitest";
import subscribeToDestinationInputs from "./subscribeToDestinationInputs.js";

describe("subscribeToDestinationInputs", () => {
  it("hears the open view and the location, and neither once released", () => {
    const navigation = createMemoryNavigation();
    const { provider } = createMachineProvider({ navigation });
    const host = readProviderHost(provider);
    const { slice, window } = provider.store.query.state.get();
    const listener = vi.fn();
    const release = subscribeToDestinationInputs(host, listener);
    host.adopt({ slice, window }, "view", "v1");
    navigation.navigate(new URLSearchParams("tab=inventory"), {
      history: "replace",
    });
    expect(listener).toHaveBeenCalledTimes(2);
    release();
    host.adopt({ slice, window }, "revert", null);
    navigation.navigate(new URLSearchParams("tab=history"), {
      history: "replace",
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("leaves nothing subscribed when the location refuses the subscription", () => {
    const navigation = createMemoryNavigation();
    const { provider } = createMachineProvider({ navigation });
    const host = readProviderHost(provider);
    const { slice, window } = provider.store.query.state.get();
    const refusing = {
      ...host,
      navigation: {
        ...host.navigation,
        subscribe: () => {
          throw new Error("refused");
        },
      },
    };
    const listener = vi.fn();
    expect(() => subscribeToDestinationInputs(refusing, listener)).toThrow(
      "refused",
    );
    host.adopt({ slice, window }, "view", "v1");
    expect(listener).not.toHaveBeenCalled();
  });

  it("hears the open view alone without a location", () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    const { slice, window } = provider.store.query.state.get();
    const listener = vi.fn();
    const release = subscribeToDestinationInputs(host, listener);
    host.adopt({ slice, window }, "view", "v1");
    expect(listener).toHaveBeenCalledTimes(1);
    release();
    host.adopt({ slice, window }, "revert", null);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
