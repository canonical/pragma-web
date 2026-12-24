// @vitest-environment jsdom
import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { createFixtureProvider, ResetProbe } from "../../../testing/index.js";

/** A provider over an address that holds a search. */
const createSearched = () =>
  createFixtureProvider(
    createRecordingNavigation({ href: "/machines", params: "q=alder" })
      .navigation,
  );

describe("a reset follows its store", () => {
  let page: ReturnType<typeof mount> | null = null;
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
  });
  const readLink = () => document.querySelector("a");

  it("is offered only while it would change something, and says where it leads", () => {
    const provider = createSearched();
    page = mount(ResetProbe, { target: document.body, props: { provider } });
    flushSync();
    expect(readLink()?.getAttribute("href")).not.toContain("q=");

    readLink()?.click();
    flushSync();

    expect(provider.store.query.state.get().slice.search).toBeNull();
    expect(readLink()).toBeNull();

    provider.store.query.setSearch("birch");
    flushSync();
    expect(readLink()).not.toBeNull();
  });

  it("reads the store that replaced the one it started with", () => {
    // Held raw: `$state` would hand out a copy, which is no provider.
    let provider = $state.raw(createFixtureProvider());
    page = mount(ResetProbe, {
      target: document.body,
      props: {
        get provider() {
          return provider;
        },
      },
    });
    flushSync();
    expect(readLink()).toBeNull();

    provider = createSearched();
    flushSync();

    expect(readLink()).not.toBeNull();
  });
});
