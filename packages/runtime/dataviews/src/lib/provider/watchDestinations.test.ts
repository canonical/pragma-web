import { describe, expect, it, vi } from "vitest";
import {
  buildStoredView,
  createManualSource,
  createRecordingNavigation,
  createStandInViewStore,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import type { NavigationAdapter } from "../navigation/index.js";
import { declareCapabilities } from "../source/index.js";
import { createSavedViews } from "../views/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import watchDestinations from "./watchDestinations.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

const createProvider = (navigation: NavigationAdapter) =>
  createDataViewsProvider({
    collection: machines,
    source: createManualSource<{ readonly id: string }>({
      capabilities: declareCapabilities(machines, {}),
    }).source,
    navigation,
    views: createSavedViews(
      createStandInViewStore({
        get: async (id) => ({
          status: "found",
          view: buildStoredView({ id, query: "" }),
        }),
      }),
    ),
  });

describe("watchDestinations", () => {
  it("follows a provider's store as it does the provider", () => {
    const { navigation, move } = createRecordingNavigation({ params: "a=1" });
    const destinations = watchDestinations(createProvider(navigation).store);
    const before = destinations.get();
    move("a=2");
    expect(destinations.get()).toBe(before + 1);
  });

  it("ticks when another parameter of the address moves", () => {
    const { navigation, move } = createRecordingNavigation({ params: "a=1" });
    const destinations = watchDestinations(createProvider(navigation));
    const listener = vi.fn();
    const stop = destinations.subscribe(listener);
    const before = destinations.get();
    move("a=2");
    expect(listener).toHaveBeenCalledOnce();
    expect(destinations.get()).toBe(before + 1);
    move("a=2");
    expect(listener).toHaveBeenCalledOnce();
    stop();
    move("a=3");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("ticks when a saved view opens", async () => {
    const { navigation } = createRecordingNavigation();
    // Tells of nothing, so the view alone is heard.
    const provider = createProvider({
      ...navigation,
      subscribe: () => () => {},
    });
    const destinations = watchDestinations(provider);
    const listener = vi.fn();
    const stop = destinations.subscribe(listener);
    const before = destinations.get();
    await provider.views?.open("mine");
    expect(listener).toHaveBeenCalled();
    expect(destinations.get()).toBeGreaterThan(before);
    stop();
    listener.mockClear();
    await provider.views?.open("theirs");
    expect(listener).not.toHaveBeenCalled();
  });

  it("counts a move made while nobody was subscribed", () => {
    const { navigation, move } = createRecordingNavigation({ params: "a=1" });
    const destinations = watchDestinations(createProvider(navigation));
    const before = destinations.get();
    move("a=2");
    expect(destinations.get()).toBe(before + 1);
    expect(destinations.get()).toBe(before + 1);
  });

  it("leaves nothing subscribed when the adapter refuses", async () => {
    const { navigation } = createRecordingNavigation();
    const refused = new Error("no subscription");
    const provider = createProvider({
      ...navigation,
      subscribe: () => {
        throw refused;
      },
    });
    const listener = vi.fn();
    expect(() => watchDestinations(provider).subscribe(listener)).toThrow(
      refused,
    );
    await provider.views?.open("mine");
    expect(listener).not.toHaveBeenCalled();
  });
});
