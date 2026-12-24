// @vitest-environment jsdom
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFixtureProvider,
  SpeakingChild,
} from "../../../testing/index.js";

describe("a part that speaks as it mounts is heard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces what a child's effect says, though it runs before the root's", async () => {
    const page = mount(SpeakingChild, {
      target: document.body,
      props: { provider: createFixtureProvider(), words: "Ready" },
    });
    flushSync();
    const region = document.querySelector(".ds.data-views-announcer");
    // On the page and empty, before it speaks.
    expect(region?.textContent).toBe("");

    await vi.advanceTimersByTimeAsync(100);
    flushSync();

    expect(region?.textContent).toBe("Ready");
    unmount(page);
  });
});
