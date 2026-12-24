// @vitest-environment jsdom
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it } from "vitest";
import {
  createFixtureProvider,
  MachinesPage,
  StatefulRoot,
} from "../../../testing/index.js";

describe("the root refuses a copied provider", () => {
  it("throws over a provider held in $state, and says how to hold one", () => {
    expect(() =>
      mount(StatefulRoot, {
        target: document.body,
        props: { given: createFixtureProvider() },
      }),
    ).toThrow(
      "DataViews requires a provider created by createDataViewsProvider. One held in $state is a copy: keep it a constant, or in $state.raw",
    );
  });

  it("draws over the provider itself", () => {
    const page = mount(MachinesPage, {
      target: document.body,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
    expect(document.querySelectorAll("tbody tr")).toHaveLength(5);
    unmount(page);
  });
});
