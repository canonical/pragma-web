// @vitest-environment jsdom
import { workloadCollection } from "@canonical/dataviews-core/testing";
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { createFixtureProvider, ScopeProbe } from "../../../testing/index.js";

describe("the scope follows its root", () => {
  it("throws outside a root", () => {
    expect(() =>
      mount(ScopeProbe, {
        target: document.body,
        props: {
          provider: createFixtureProvider(),
          rooted: false,
          onread: vi.fn(),
        },
      }),
    ).toThrow("getDataViews must be used inside a DataViews root");
  });

  it("throws over another collection than the root's", () => {
    expect(() =>
      mount(ScopeProbe, {
        target: document.body,
        props: {
          provider: createFixtureProvider(),
          collection: workloadCollection,
          onread: vi.fn(),
        },
      }),
    ).toThrow(
      "getDataViews was given a collection other than the one its provider was built over",
    );
  });

  it("reads the provider that replaced the one it started with", () => {
    const second = createFixtureProvider();
    second.store.query.navigateWindow({ page: 2 });
    // Held raw: `$state` would hand the root a copy, which it refuses.
    let provider = $state.raw(createFixtureProvider());
    const page = mount(ScopeProbe, {
      target: document.body,
      props: {
        get provider() {
          return provider;
        },
        onread: vi.fn(),
      },
    });
    flushSync();
    expect(document.querySelector("output")?.textContent).toBe("1");

    provider = second;
    flushSync();

    expect(document.querySelector("output")?.textContent).toBe("2");
    unmount(page);
  });

  it("tells a reader of one value only when what it selects changes", () => {
    const provider = createFixtureProvider();
    const onread = vi.fn();
    const page = mount(ScopeProbe, {
      target: document.body,
      props: { provider, onread },
    });
    flushSync();
    expect(onread).toHaveBeenCalledTimes(1);

    // The query moves, and the page it selects does not.
    provider.store.query.setSearch("alder");
    flushSync();
    expect(onread).toHaveBeenCalledTimes(1);

    provider.store.query.setSearch("");
    provider.store.query.navigateWindow({ page: 2 });
    flushSync();
    expect(onread).toHaveBeenCalledTimes(2);
    expect(onread).toHaveBeenLastCalledWith(2);
    unmount(page);
  });
});
