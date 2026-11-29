import type { PlatformLocation } from "./types.js";

/** The browser frame the platform reads: its address, history and Back. */
type BrowserFrame = {
  readonly location: { readonly href: string };
  readonly history: {
    readonly pushState: (data: null, unused: string, url: string) => void;
    readonly replaceState: (data: null, unused: string, url: string) => void;
  };
  readonly addEventListener: (type: "popstate", listener: () => void) => void;
  readonly removeEventListener: (
    type: "popstate",
    listener: () => void,
  ) => void;
};

/** Whether a global is a browser frame with an address and a history. */
const isBrowserFrame = (value: unknown): value is BrowserFrame =>
  typeof value === "object" &&
  value !== null &&
  "location" in value &&
  "history" in value;

/** The browser's frame, read when it is used; throws where there is none. */
const readFrame = (): BrowserFrame => {
  const frame: unknown = Reflect.get(globalThis, "window");
  if (!isBrowserFrame(frame)) {
    throw new Error(
      "createWindowNavigation needs a browser window, or a platform",
    );
  }
  return frame;
};

/**
 * The browser's frame as a platform: its address, a step of its history
 * pushed or replaced, and its subscribers told of each navigation made here
 * and of every `popstate`. The frame is read at each call, so building one
 * where there is no window throws only once it is used.
 *
 * @note Impure by design: reads and moves the browser's history.
 */
export default function createFramePlatform(): PlatformLocation {
  const listeners = new Set<(location: string) => void>();
  return {
    getLocation: () => readFrame().location.href,
    navigate(url, options): void {
      const { history, location } = readFrame();
      if (options?.replace === true) {
        history.replaceState(null, "", url);
      } else {
        history.pushState(null, "", url);
      }
      for (const listener of [...listeners]) {
        listener(location.href);
      }
    },
    subscribe(listener) {
      const frame = readFrame();
      // Its own handlers, so one release never deafens another subscriber.
      const hear = (href: string): void => listener(href);
      const handlePopState = (): void => listener(frame.location.href);
      listeners.add(hear);
      frame.addEventListener("popstate", handlePopState);
      return () => {
        listeners.delete(hear);
        frame.removeEventListener("popstate", handlePopState);
      };
    },
  };
}
