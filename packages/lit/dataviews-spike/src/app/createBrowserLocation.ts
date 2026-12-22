import {
  createPlatformLocation,
  type QueryLocation,
} from "@canonical/dataviews-core";

/** The page's own address, without a router. */
export default function createBrowserLocation(): QueryLocation {
  const listeners = new Set<(location: string) => void>();
  const notify = (): void => {
    for (const listener of [...listeners]) {
      listener(window.location.href);
    }
  };
  return createPlatformLocation({
    getLocation: () => window.location.href,
    navigate(url, options) {
      window.history[options?.replace ? "replaceState" : "pushState"](
        null,
        "",
        url,
      );
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0) {
        window.addEventListener("popstate", notify);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener("popstate", notify);
        }
      };
    },
  });
}
