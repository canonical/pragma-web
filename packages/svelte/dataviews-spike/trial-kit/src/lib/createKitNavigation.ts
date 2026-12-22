import {
  createWindowNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";

/**
 * The address as SvelteKit 3 moves it. Called while a component initialises,
 * since `afterNavigate` asks for it; the server reads the request's address.
 */
export default function createKitNavigation({
  shallow = false,
}: {
  /** Move the address without running `load` again: the source fetches. */
  readonly shallow?: boolean;
} = {}): NavigationAdapter {
  const listeners = new Set<(location: string | URL) => void>();
  const notify = (): void => {
    for (const listener of [...listeners]) listener(readUrl());
  };
  /** The newest write; one superseded says nothing when it settles. */
  let newest: symbol | null = null;
  const readUrl = (): string => (page.shallow?.url ?? page.url).href;
  afterNavigate(({ type }) => {
    if (type === "enter") return;
    notify();
  });
  return createWindowNavigation({
    platform: {
      getLocation: readUrl,
      navigate(url, options) {
        const write = Symbol(url);
        newest = write;
        // A navigation the page refused never lands: say where it stands.
        const settle = (): void => {
          if (newest === write) notify();
        };
        goto(url, {
          replace: options?.replace === true,
          reset: false,
          shallow,
        }).then(settle, settle);
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
  });
}
