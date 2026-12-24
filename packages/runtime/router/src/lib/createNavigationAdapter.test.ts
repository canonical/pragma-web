import { describe, expect, it, vi } from "vitest";
import createNavigationAdapter from "./createNavigationAdapter.js";

interface FakeInterceptOptions {
  handler?: () => void | Promise<void>;
  focusReset?: "after-transition" | "manual";
  scroll?: "after-transition" | "manual";
}

function createFakeNavigationWindow(initialHref = "https://example.com/") {
  let navigateListener:
    | ((event: {
        navigationType: string;
        destination: { url: string };
        canIntercept: boolean;
        hashChange: boolean;
        downloadRequest: string | null;
        intercept: (options?: FakeInterceptOptions) => void;
      }) => void)
    | null = null;

  /** The listeners for what became of a navigation, by event type. */
  const outcomeListeners = new Map<string, () => void>();

  /** The current entry's address while `location` trails it. */
  let entryAhead: string | null = null;

  const navigationWindow = {
    location: { href: initialHref },
    // Set to emulate the real Navigation API's `{ committed, finished }`
    // return value; `undefined` emulates environments without it.
    nextNavigateResult: undefined as
      | { committed?: Promise<unknown>; finished?: Promise<unknown> }
      | undefined,
    navigation: {
      get currentEntry() {
        return { url: entryAhead ?? navigationWindow.location.href };
      },
      navigate(url: string, options?: { history?: "push" | "replace" }) {
        const destination = new URL(url, navigationWindow.location.href).href;

        // As in the browser, the navigate event fires synchronously inside
        // navigation.navigate(), before the URL changes.
        navigateListener?.({
          navigationType: options?.history ?? "push",
          destination: { url: destination },
          canIntercept: true,
          hashChange: false,
          downloadRequest: null,
          intercept: (interceptOptions?: FakeInterceptOptions) => {
            navigationWindow.lastInterceptOptions = interceptOptions;
          },
        });
        navigationWindow.location.href = destination;

        return navigationWindow.nextNavigateResult;
      },
      addEventListener(type: string, listener: unknown) {
        if (type === "navigate") {
          navigateListener = listener as typeof navigateListener;
        } else {
          outcomeListeners.set(type, listener as () => void);
        }
      },
      removeEventListener(type: string, listener: unknown) {
        if (navigateListener === listener) {
          navigateListener = null;
        }

        outcomeListeners.delete(type);
      },
    },
    lastInterceptOptions: undefined as FakeInterceptOptions | undefined,
    dispatchNavigate(nextHref: string, navigationType: string = "traverse") {
      // As in the browser, the navigate event fires before the URL changes.
      navigateListener?.({
        navigationType,
        destination: { url: nextHref },
        canIntercept: true,
        hashChange: false,
        downloadRequest: null,
        intercept: (options?: FakeInterceptOptions) => {
          navigationWindow.lastInterceptOptions = options;
        },
      });
      navigationWindow.location.href = nextHref;
    },
    /** The address moves, and the browser says so. */
    land(nextHref: string) {
      entryAhead = null;
      navigationWindow.location.href = nextHref;
      outcomeListeners.get("currententrychange")?.();
    },
    /** The entry moves and the browser says so; `location` trails it. */
    landAhead(nextHref: string) {
      entryAhead = nextHref;
      outcomeListeners.get("currententrychange")?.();
    },
    /** The browser gives the navigation under way up. */
    fail() {
      outcomeListeners.get("navigateerror")?.();
    },
    dispatchNavigateRaw(
      event: Parameters<NonNullable<typeof navigateListener>>[0],
    ) {
      navigateListener?.(event);
    },
  };

  return navigationWindow;
}

/** A navigate event of the browser's own, as Back or a plain link fires. */
const buildEvent = (url: string) => ({
  navigationType: "traverse",
  destination: { url },
  canIntercept: true,
  hashChange: false,
  downloadRequest: null,
  intercept: () => {},
});

describe("createNavigationAdapter (Navigation API)", () => {
  it("throws when the Navigation API is unavailable", () => {
    expect(() => {
      createNavigationAdapter();
    }).toThrow("Navigation adapter requires a window with the Navigation API.");
  });

  it("publishes push and replace navigations to subscribers", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const listener = vi.fn<(location: string | URL) => void>();

    adapter.subscribe(listener);
    adapter.navigate("/docs");
    adapter.navigate("/docs?page=2", { replace: true });

    expect(adapter.getLocation()).toMatchObject({
      pathname: "/docs",
      search: "?page=2",
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("relays traverse navigations and detaches listeners after unsubscribe", () => {
    const navigationWindow = createFakeNavigationWindow(
      "https://example.com/start",
    );
    const adapter = createNavigationAdapter(navigationWindow);
    const firstListener = vi.fn<(location: string | URL) => void>();
    const secondListener = vi.fn<(location: string | URL) => void>();

    const unsubscribeFirst = adapter.subscribe(firstListener);
    const unsubscribeSecond = adapter.subscribe(secondListener);

    navigationWindow.dispatchNavigate("https://example.com/back", "traverse");
    unsubscribeFirst();
    navigationWindow.dispatchNavigate("https://example.com/next", "traverse");
    unsubscribeSecond();
    navigationWindow.dispatchNavigate(
      "https://example.com/ignored",
      "traverse",
    );

    expect(firstListener).toHaveBeenCalledTimes(1);
    expect(secondListener).toHaveBeenCalledTimes(2);
    expect(firstListener).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/back" }),
      expect.any(Promise),
    );
    expect(secondListener).toHaveBeenLastCalledWith(
      expect.objectContaining({ pathname: "/next" }),
      expect.any(Promise),
    );
  });

  it("intercepts push and replace events the router did not start", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const listener = vi.fn<(location: string | URL) => void>();

    adapter.subscribe(listener);
    navigationWindow.dispatchNavigate("https://example.com/push", "push");
    navigationWindow.dispatchNavigate("https://example.com/replace", "replace");

    // A plain link's push or replace is intercepted so the browser does not
    // reload, and the router follows the destination the event names.
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ pathname: "/push" }),
      expect.any(Promise),
    );
    expect(listener).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ pathname: "/replace" }),
      expect.any(Promise),
    );
  });

  describe("a page opened by a text-fragment link", () => {
    const opened = "https://example.com/machines?q=one";

    /** A window whose entry keeps the directive `location` never shows. */
    const open = () => {
      const navigationWindow = createFakeNavigationWindow(opened);

      navigationWindow.landAhead(`${opened}#:~:text=detail`);

      return navigationWindow;
    };

    it("reads the address without the directive, as location does", () => {
      const adapter = createNavigationAdapter(open());

      expect(String(adapter.getLocation())).toBe(opened);
    });

    it("keeps a hash that comes before the directive", () => {
      const navigationWindow = createFakeNavigationWindow(opened);

      navigationWindow.landAhead(`${opened}#rack:~:text=detail`);

      expect(
        String(createNavigationAdapter(navigationWindow).getLocation()),
      ).toBe(`${opened}#rack`);
    });

    it("tells a navigation to such a link without the directive", async () => {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);
      const listener =
        vi.fn<(location: string | URL, moved?: Promise<boolean>) => void>();

      adapter.subscribe(listener);
      navigationWindow.dispatchNavigateRaw(
        buildEvent(`${opened}#:~:text=detail`),
      );
      navigationWindow.landAhead(`${opened}#:~:text=detail`);

      expect(String(listener.mock.calls[0]?.[0])).toBe(opened);
      await expect(listener.mock.calls[0]?.[1]).resolves.toBe(true);
    });

    it("promises nothing for a reload of the page", () => {
      const navigationWindow = open();
      const listener =
        vi.fn<(location: string | URL, moved?: Promise<boolean>) => void>();

      createNavigationAdapter(navigationWindow).subscribe(listener);
      navigationWindow.dispatchNavigateRaw(
        buildEvent(`${opened}#:~:text=detail`),
      );

      expect(listener.mock.calls[0]?.[1]).toBeUndefined();
    });
  });

  describe("a navigation the browser starts", () => {
    /** An adapter with one subscriber, and what a navigation hands it. */
    const begin = (destination: string) => {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);
      const listener =
        vi.fn<(location: string | URL, moved?: Promise<boolean>) => void>();
      const unsubscribe = adapter.subscribe(listener);

      navigationWindow.dispatchNavigateRaw(buildEvent(destination));

      return {
        navigationWindow,
        unsubscribe,
        moved: listener.mock.calls[0]?.[1],
      };
    };

    it("says the address moved once it names the destination", async () => {
      const { navigationWindow, moved } = begin("https://example.com/back");
      let settled = false;

      void moved?.then(() => {
        settled = true;
      });
      // An entry change elsewhere, a hash change for one, is not the move.
      navigationWindow.land("https://example.com/#section");
      await Promise.resolve();
      expect(settled).toBe(false);

      navigationWindow.land("https://example.com/back");
      await expect(moved).resolves.toBe(true);
    });

    it("says the address moved where location trails the current entry", async () => {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);
      const listener =
        vi.fn<(location: string | URL, moved?: Promise<boolean>) => void>();

      adapter.subscribe(listener);
      navigationWindow.dispatchNavigateRaw(
        buildEvent("https://example.com/back"),
      );
      navigationWindow.landAhead("https://example.com/back");

      await expect(listener.mock.calls[0]?.[1]).resolves.toBe(true);
      expect(navigationWindow.location.href).toBe("https://example.com/");
      expect(adapter.getLocation()).toMatchObject({ pathname: "/back" });
    });

    it("says the address never moved for a navigation given up", async () => {
      const { navigationWindow, moved } = begin("https://example.com/back");

      navigationWindow.fail();
      await expect(moved).resolves.toBe(false);
      // A later failure has nothing left to settle.
      navigationWindow.fail();
    });

    it("says the address never moved for a navigation overtaken", async () => {
      const { navigationWindow, moved } = begin("https://example.com/back");

      navigationWindow.dispatchNavigateRaw(buildEvent("https://example.com/b"));
      navigationWindow.land("https://example.com/back");
      await expect(moved).resolves.toBe(false);
    });

    it("says the address never moved once nothing is subscribed", async () => {
      const { unsubscribe, moved } = begin("https://example.com/back");

      unsubscribe();
      await expect(moved).resolves.toBe(false);
    });

    it("promises nothing where the address already names the destination", () => {
      // A reload, or a link to the page already shown.
      expect(begin("https://example.com/").moved).toBeUndefined();
    });

    it("promises nothing for a navigation the router asked for", () => {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);
      const listener = vi.fn();

      adapter.subscribe(listener);
      adapter.navigate("/docs");

      expect(listener).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ pathname: "/docs" }),
        undefined,
      );
    });
  });

  it("leaves download navigations to the browser", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const listener = vi.fn<(location: string | URL) => void>();
    const intercept = vi.fn();

    adapter.subscribe(listener);

    navigationWindow.dispatchNavigateRaw({
      navigationType: "push",
      destination: { url: "https://example.com/api/finance/export.zip" },
      canIntercept: true,
      hashChange: false,
      downloadRequest: "export.zip",
      intercept,
    });

    expect(intercept).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it("ignores hash-change navigate events", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const listener = vi.fn<(location: string | URL) => void>();

    adapter.subscribe(listener);

    navigationWindow.dispatchNavigateRaw({
      navigationType: "traverse",
      destination: { url: "https://example.com/#section" },
      canIntercept: true,
      hashChange: true,
      downloadRequest: null,
      intercept: vi.fn(),
    });

    expect(listener).toHaveBeenCalledTimes(0);
  });

  it("ignores navigate events that cannot be intercepted", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const listener = vi.fn<(location: string | URL) => void>();

    adapter.subscribe(listener);
    navigationWindow.location.href = "https://example.com/external";
    // biome-ignore lint/suspicious/noExplicitAny: test mock override
    const getListener = (navigationWindow.navigation as any)
      .addEventListener as (...args: unknown[]) => unknown;
    void getListener;

    expect(listener).toHaveBeenCalledTimes(0);
  });

  it("catches rejections from the navigation transition promises", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);

    try {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);

      // A superseded navigation rejects both transition promises.
      navigationWindow.nextNavigateResult = {
        committed: Promise.reject(new Error("aborted")),
        finished: Promise.reject(new Error("superseded")),
      };
      adapter.navigate("/docs");

      // Partial results (either promise absent) must also be tolerated.
      navigationWindow.nextNavigateResult = {
        committed: Promise.resolve(null),
      };
      adapter.navigate("/docs?page=2");

      navigationWindow.nextNavigateResult = {
        finished: Promise.reject(new Error("superseded")),
      };
      adapter.navigate("/guides", { replace: true });

      // Drain microtasks twice so any unhandled rejection gets reported.
      await new Promise((resolve) => setImmediate(resolve));
      await new Promise((resolve) => setImmediate(resolve));

      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("hands the tracked router load to the intercept handler", async () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);

    adapter.subscribe(() => {});

    let releaseLoad!: () => void;
    const load = new Promise<void>((resolve) => {
      releaseLoad = resolve;
    });

    adapter.trackLoad?.(load);
    navigationWindow.dispatchNavigate("https://example.com/docs", "push");

    const handler = navigationWindow.lastInterceptOptions?.handler;

    expect(handler).toBeTypeOf("function");

    let settled = false;
    const handled = Promise.resolve(handler?.()).then(() => {
      settled = true;
    });

    await new Promise((resolve) => setImmediate(resolve));
    expect(settled).toBe(false);

    releaseLoad();
    await handled;
    expect(settled).toBe(true);
  });

  it("resolves the intercept handler even when the tracked load rejects", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);

    try {
      const navigationWindow = createFakeNavigationWindow();
      const adapter = createNavigationAdapter(navigationWindow);

      adapter.subscribe(() => {});
      adapter.trackLoad?.(Promise.reject(new Error("load failed")));
      navigationWindow.dispatchNavigate("https://example.com/docs", "push");

      const handler = navigationWindow.lastInterceptOptions?.handler;

      await expect(Promise.resolve(handler?.())).resolves.toBeUndefined();

      await new Promise((resolve) => setImmediate(resolve));
      await new Promise((resolve) => setImmediate(resolve));
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("resolves the intercept handler when no load was tracked", async () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);

    adapter.subscribe(() => {});
    navigationWindow.dispatchNavigate("https://example.com/docs", "push");

    const handler = navigationWindow.lastInterceptOptions?.handler;

    await expect(Promise.resolve(handler?.())).resolves.toBeUndefined();
  });

  it("leaves scroll and focus to the router for the navigations it asks for", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);

    adapter.subscribe(() => {});

    // Left to the browser, an intercepted push or replace scrolls to the top
    // and moves focus to <body> once the handler settles.
    adapter.navigate("/docs");
    expect(navigationWindow.lastInterceptOptions).toMatchObject({
      focusReset: "manual",
      scroll: "manual",
    });

    navigationWindow.lastInterceptOptions = undefined;
    adapter.navigate("/docs?page=2", { replace: true });
    expect(navigationWindow.lastInterceptOptions).toMatchObject({
      focusReset: "manual",
      scroll: "manual",
    });
  });

  it("keeps the browser's scroll and focus handling for navigations it did not ask for", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);

    adapter.subscribe(() => {});
    adapter.navigate("/docs");

    for (const navigationType of ["traverse", "push", "replace", "reload"]) {
      navigationWindow.dispatchNavigate(
        "https://example.com/elsewhere",
        navigationType,
      );

      expect(navigationWindow.lastInterceptOptions).not.toHaveProperty(
        "focusReset",
      );
      expect(navigationWindow.lastInterceptOptions).not.toHaveProperty(
        "scroll",
      );
    }
  });

  it("stops claiming navigations once a navigate() call throws", () => {
    const navigationWindow = createFakeNavigationWindow();
    const adapter = createNavigationAdapter(navigationWindow);
    const navigate = navigationWindow.navigation.navigate;

    adapter.subscribe(() => {});
    navigationWindow.navigation.navigate = () => {
      throw new TypeError("Invalid URL");
    };

    expect(() => {
      adapter.navigate("http://[");
    }).toThrow("Invalid URL");

    navigationWindow.navigation.navigate = navigate;
    navigationWindow.dispatchNavigate("https://example.com/back", "traverse");

    expect(navigationWindow.lastInterceptOptions).not.toHaveProperty("scroll");
  });
});
