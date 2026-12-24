// @vitest-environment jsdom
import type { NavigationAdapter } from "@canonical/dataviews-core";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SetupProbe } from "../../../testing/index.js";
import useKitNavigation from "../../lib/kit/useKitNavigation.svelte.js";

/** SvelteKit's own modules, which stand only inside an application of its. */
const kit = vi.hoisted(() => ({
  env: { browser: true },
  navigation: { goto: vi.fn(async () => {}) },
  state: {
    navigating: { to: null },
    page: {
      shallow: null,
      url: new URL("https://example.test/machines?page=1"),
    },
  },
}));
vi.mock("$app/env", () => ({
  get browser() {
    return kit.env.browser;
  },
}));
vi.mock("$app/navigation", () => kit.navigation);
vi.mock("$app/state", () => kit.state);

describe("the SvelteKit adapter moves nothing on a server", () => {
  let own: NavigationAdapter;
  let beside: NavigationAdapter;
  let page: ReturnType<typeof mount>;
  beforeEach(() => {
    vi.useFakeTimers();
    page = mount(SetupProbe, {
      target: document.body,
      props: {
        onsetup: () => {
          own = useKitNavigation();
          beside = useKitNavigation();
        },
      },
    });
    flushSync();
    // SvelteKit has started: a move is no longer held.
    vi.runAllTimers();
  });
  afterEach(() => {
    unmount(page);
    vi.useRealTimers();
    kit.navigation.goto.mockClear();
  });

  it.each([
    { where: "a browser", browser: true, moves: 1, read: "page=2" },
    { where: "a server", browser: false, moves: 0, read: "page=1" },
  ])(
    "asks SvelteKit for $moves moves in $where, where a second adapter reads $read",
    ({ browser, moves, read }) => {
      kit.env.browser = browser;

      own.navigate(new URLSearchParams("page=2"), {
        history: "push",
        keepsQuery: false,
      });

      expect(kit.navigation.goto).toHaveBeenCalledTimes(moves);
      expect(beside.read().toString()).toBe(read);
    },
  );
});
