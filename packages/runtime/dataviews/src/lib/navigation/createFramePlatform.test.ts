import { afterEach, describe, expect, it, vi } from "vitest";
import createFramePlatform from "./createFramePlatform.js";

/** A frame on one address whose `popstate` listeners can be fired. */
const stubFrame = () => {
  let href = "https://example.com/machines";
  const popstate = new Set<() => void>();
  vi.stubGlobal("window", {
    location: {
      get href() {
        return href;
      },
    },
    history: {
      pushState: (_: null, __: string, url: string) => {
        href = new URL(url, href).href;
      },
      replaceState: (_: null, __: string, url: string) => {
        href = new URL(url, href).href;
      },
    },
    addEventListener: (_: "popstate", listener: () => void) => {
      popstate.add(listener);
    },
    removeEventListener: (_: "popstate", listener: () => void) => {
      popstate.delete(listener);
    },
  });
  return {
    popState(): void {
      for (const listener of [...popstate]) {
        listener();
      }
    },
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createFramePlatform", () => {
  it("keeps one subscriber hearing after another, of the same listener, is released", () => {
    const frame = stubFrame();
    const platform = createFramePlatform();
    const listener = vi.fn();
    const first = platform.subscribe(listener);
    platform.subscribe(listener);
    first();
    platform.navigate("/machines?q=yak");
    frame.popState();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(
      "https://example.com/machines?q=yak",
    );
  });

  it("reads the frame only once it is used", () => {
    vi.stubGlobal("window", undefined);
    const platform = createFramePlatform();
    expect(() => platform.getLocation()).toThrow(
      "createWindowNavigation needs a browser window, or a platform",
    );
  });
});
