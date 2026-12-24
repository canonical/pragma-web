import { createMemoryAdapter } from "@canonical/router-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import createWindowNavigation from "./createWindowNavigation.js";

/**
 * The duplicate-preserving transport fixture: repeated query values must
 * survive navigation, read, paging, sorting and back/forward through the
 * router's own memory adapter. The same fixture through the router itself
 * is an integration test under `src/testing/integration`.
 */

const createHarness = () => {
  const adapter = createMemoryAdapter();
  adapter.navigate("/machines");
  const navigation = createWindowNavigation({ platform: adapter });
  return { adapter, navigation };
};

/** Navigate to these parameters in a mode, `replace` unless given. */
const go = (
  navigation: ReturnType<typeof createWindowNavigation>,
  params: string | URLSearchParams,
  history: "push" | "replace" = "replace",
): void => {
  navigation.navigate(new URLSearchParams(params), {
    history,
    keepsQuery: false,
  });
};

/**
 * A browser frame of the shape the default platform reads: an address,
 * a history whose steps are counted, and Back as a `popstate`.
 */
const stubFrame = (href: string) => {
  const steps = [new URL(href)];
  const popstate = new Set<() => void>();
  const frame = {
    location: {
      get href() {
        return steps.at(-1)?.href;
      },
    },
    history: {
      pushState: (_: unknown, __: string, url: string) => {
        steps.push(new URL(url, steps.at(-1)));
      },
      replaceState: (_: unknown, __: string, url: string) => {
        steps.splice(-1, 1, new URL(url, steps.at(-1)));
      },
    },
    addEventListener: (_: "popstate", listener: () => void) => {
      popstate.add(listener);
    },
    removeEventListener: (_: "popstate", listener: () => void) => {
      popstate.delete(listener);
    },
  };
  vi.stubGlobal("window", frame);
  return {
    steps,
    back(): void {
      steps.pop();
      for (const listener of [...popstate]) {
        listener();
      }
    },
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createWindowNavigation", () => {
  describe("URL transport over the platform adapter", () => {
    it("preserves repeated query values through navigate and read", () => {
      const { navigation } = createHarness();
      const next = new URLSearchParams();
      next.append("status", "failed");
      next.append("status", "cancelled");
      next.append("sort", "updated__desc");
      go(navigation, next);
      expect(navigation.read().getAll("status")).toEqual([
        "failed",
        "cancelled",
      ]);
    });

    it("preserves repeated values when paging and sorting", () => {
      const { navigation } = createHarness();
      go(navigation, "status=failed&status=cancelled");
      const paged = navigation.read();
      paged.set("page", "2");
      paged.append("sort", "status__asc");
      paged.append("sort", "updated__desc");
      go(navigation, paged);
      expect(navigation.read().getAll("status")).toEqual([
        "failed",
        "cancelled",
      ]);
      expect(navigation.read().get("page")).toBe("2");
      expect(navigation.read().getAll("sort")).toEqual([
        "status__asc",
        "updated__desc",
      ]);
    });

    it("preserves repeated values through back and forward", () => {
      const { adapter, navigation } = createHarness();
      go(navigation, "status=failed&status=cancelled", "push");
      go(navigation, "status=failed", "push");
      adapter.back();
      expect(navigation.read().getAll("status")).toEqual([
        "failed",
        "cancelled",
      ]);
      adapter.forward();
      expect(navigation.read().getAll("status")).toEqual(["failed"]);
    });

    it("pushes or replaces as asked", () => {
      const { adapter, navigation } = createHarness();
      go(navigation, "status=failed", "replace");
      go(navigation, "status=cancelled", "push");
      go(navigation, "status=deployed", "replace");
      adapter.back();
      expect(navigation.read().getAll("status")).toEqual(["failed"]);
      adapter.forward();
      expect(navigation.read().getAll("status")).toEqual(["deployed"]);
    });

    it.each([true, false])(
      "tells the platform whether the query is kept: %s",
      (keepsQuery) => {
        const adapter = createMemoryAdapter();
        const navigate = vi.spyOn(adapter, "navigate");
        createWindowNavigation({ platform: adapter }).navigate(
          new URLSearchParams("q=yak"),
          { history: "push", keepsQuery },
        );
        expect(navigate).toHaveBeenCalledWith("/?q=yak", {
          replace: false,
          keepsQuery,
        });
      },
    );

    it("navigates to an empty query as a clean href", () => {
      const { adapter, navigation } = createHarness();
      go(navigation, "status=failed");
      go(navigation, "");
      expect(navigation.read().toString()).toBe("");
      expect(adapter.getLocation().search).toBe("");
    });

    it("propagates a throwing listener to the caller", () => {
      const { navigation } = createHarness();
      navigation.subscribe(() => {
        throw new Error("listener exploded");
      });
      expect(() => go(navigation, "status=failed")).toThrow(
        "listener exploded",
      );
      expect(navigation.read().get("status")).toBe("failed");
    });

    it("preserves the host's hash across navigations", () => {
      const { adapter, navigation } = createHarness();
      adapter.navigate("/machines#table");
      go(navigation, "status=failed");
      expect(adapter.getLocation().hash).toBe("#table");
      expect(adapter.getLocation().pathname).toBe("/machines");
    });

    it("notifies subscribers of its own navigations", () => {
      const { navigation } = createHarness();
      let notifications = 0;
      navigation.subscribe(() => {
        notifications += 1;
      });
      go(navigation, "status=failed");
      expect(notifications).toBe(1);
    });

    it("spells an href as the current path and the parameters", () => {
      const { adapter, navigation } = createHarness();
      adapter.navigate("/machines?q=yak#table");
      expect(navigation.spellHref?.(new URLSearchParams("status=failed"))).toBe(
        "/machines?status=failed",
      );
      expect(navigation.spellHref?.(new URLSearchParams())).toBe("/machines");
    });
  });

  describe("input normalization", () => {
    const createPlatform = (location: string | URL) => {
      let current = location;
      const listeners = new Set<(next: string | URL) => void>();
      const platform = {
        getLocation: () => current,
        navigate: (url: string) => {
          current = url;
          for (const listener of [...listeners]) {
            listener(url);
          }
        },
        subscribe: (listener: (next: string | URL) => void) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
      };
      return createWindowNavigation({ platform });
    };

    it("resolves URL instances", () => {
      const navigation = createPlatform(
        new URL("/machines?status=failed", "http://localhost"),
      );
      expect(navigation.read().get("status")).toBe("failed");
    });

    it("resolves absolute URL strings", () => {
      const navigation = createPlatform(
        "http://localhost/machines?status=failed",
      );
      expect(navigation.read().get("status")).toBe("failed");
    });

    it("resolves relative hrefs against the local base", () => {
      const navigation = createPlatform("/machines?status=failed");
      expect(navigation.read().get("status")).toBe("failed");
    });
  });

  describe("over a platform that tells of a move before the address changed", () => {
    /** A platform on a machines page, whose moves the test tells by hand. */
    const createEarlyHarness = () => {
      let href = "https://pragma.test/machines?q=one";
      let tell!: (location: string, moved?: Promise<boolean>) => void;
      const navigation = createWindowNavigation({
        platform: {
          getLocation: () => href,
          navigate: () => {},
          subscribe: (listener) => {
            tell = listener;
            return () => {};
          },
        },
      });
      const heard = vi.fn();
      const release = navigation.subscribe(heard);
      return {
        heard,
        release,
        /** A move begins; the returned function lands or cancels it. */
        begin(location: string) {
          let settle!: (landed: boolean) => void;
          tell(
            location,
            new Promise<boolean>((resolve) => {
              settle = resolve;
            }),
          );
          return async (landed: boolean): Promise<void> => {
            if (landed) href = new URL(location, href).href;
            settle(landed);
            await Promise.resolve();
          };
        },
      };
    };

    it("hears a move at once when told of it once made", () => {
      const listeners = new Set<(location: string) => void>();
      const navigation = createWindowNavigation({
        platform: {
          getLocation: () => "https://pragma.test/machines?q=two",
          navigate: () => {},
          subscribe: (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
          },
        },
      });
      const heard = vi.fn();
      const stop = navigation.subscribe(heard);
      for (const listener of listeners) {
        listener("/machines?q=two");
      }
      expect(heard).toHaveBeenCalledOnce();
      stop();
      expect(listeners.size).toBe(0);
    });

    it("hears a move told early only once it landed", async () => {
      const { begin, heard } = createEarlyHarness();
      const settle = begin("/machines?q=zero");
      await Promise.resolve();
      expect(heard).not.toHaveBeenCalled();
      await settle(true);
      expect(heard).toHaveBeenCalledOnce();
    });

    it("hears nothing of a move that was cancelled or overtaken", async () => {
      const { begin, heard } = createEarlyHarness();
      await begin("/machines?q=zero")(false);
      expect(heard).not.toHaveBeenCalled();
    });

    it("hears nothing of a move that lands after the release", async () => {
      const { begin, heard, release } = createEarlyHarness();
      const settle = begin("/machines?q=zero");
      release();
      await settle(true);
      expect(heard).not.toHaveBeenCalled();
    });

    it("hears no move to another page, and Back from it to its own", async () => {
      const { begin, heard } = createEarlyHarness();
      await begin("/machines/7")(true);
      expect(heard).not.toHaveBeenCalled();
      await begin("/machines?q=one")(true);
      expect(heard).toHaveBeenCalledOnce();
    });
  });

  describe("over the browser's frame", () => {
    it("reads the frame's address", () => {
      stubFrame("https://example.com/machines?status=failed");
      expect(createWindowNavigation().read().get("status")).toBe("failed");
    });

    it("pushes a step of the frame's history, or replaces it", () => {
      const { steps } = stubFrame("https://example.com/machines");
      const navigation = createWindowNavigation();
      go(navigation, "status=failed", "push");
      go(navigation, "status=cancelled", "replace");
      expect(steps.map((step) => step.search)).toEqual([
        "",
        "?status=cancelled",
      ]);
    });

    it("tells a subscriber of its navigations and of Back until it unsubscribes", () => {
      const frame = stubFrame("https://example.com/machines");
      const navigation = createWindowNavigation();
      const heard: string[] = [];
      const unsubscribe = navigation.subscribe(() => {
        heard.push(navigation.read().toString());
      });
      go(navigation, "status=failed", "push");
      frame.back();
      unsubscribe();
      go(navigation, "status=cancelled", "push");
      frame.back();
      expect(heard).toEqual(["status=failed", ""]);
    });

    it("throws where there is no frame to stand on", () => {
      vi.stubGlobal("window", undefined);
      expect(() => createWindowNavigation().read()).toThrow(
        "createWindowNavigation needs a browser window, or a platform",
      );
    });
  });
});
