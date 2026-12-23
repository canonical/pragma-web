import {
  createWindowNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { onMount, untrack } from "svelte";
import { goto } from "$app/navigation";
import { navigating, page } from "$app/state";

/** A move the core made. */
type Move = {
  readonly href: string;
  readonly isPush: boolean;
  /** The page has the rows of its query already, so nothing need load. */
  readonly isLoaded: boolean;
  /** Held until SvelteKit starts, under way, or answered by `goto`. */
  status: "held" | "sent" | "ended";
};

/**
 * The newest move until the page has settled, and who hears one. Both are the
 * document's, so a second provider hears the first one's move at once and
 * builds on it. Only the browser writes them: a server never moves an address.
 */
let asked: Move | null = null;
/** Where the list last stood, and the address its rows were loaded for. */
let beneath: { readonly loaded: string; readonly href: string } | null = null;
const listeners = new Set<() => void>();
const tell = (): void => {
  for (const listener of [...listeners]) listener();
};

/**
 * The address as SvelteKit 3 moves it. Called while a component initialises;
 * the server reads the request's address.
 */
export default function useKitNavigation(): NavigationAdapter {
  /** The newest move this adapter made. */
  let own: Move | null = null;
  let isStarted = false;

  /**
   * Where the page stands: its own shallow moves count. What an application
   * lays over it with one, such as a photo, is not the list's: the list then
   * stands where it last stood on the page still loaded beneath.
   */
  const readStanding = (): string => {
    const { shallow, url } = page;
    if (shallow === null) return url.href;
    if (shallow.url.pathname === url.pathname) return shallow.url.href;
    return beneath?.loaded === url.href ? beneath.href : url.href;
  };
  const readUrl = (): string => untrack(() => asked?.href ?? readStanding());

  /** Tell the core where the page stands, once nothing is under way. */
  const settle = (): void => {
    if (navigating.to !== null) return;
    if (asked !== null && asked.status !== "ended") return;
    asked = null;
    tell();
  };
  const send = (move: Move): void => {
    move.status = "sent";
    const end = (): void => {
      move.status = "ended";
      if (asked === move) settle();
    };
    // Refused by the page or overtaken by another, it ends all the same.
    goto(move.href, {
      replace: !move.isPush,
      reset: false,
      shallow: move.isLoaded,
    }).then(end, end);
  };
  /** Whether a move adds no history entry once another one overtakes it. */
  const isLost = (move: Move): boolean =>
    move.status === "held" || move.href !== untrack(readStanding);

  // Every way the address moves shows here: a link, Back, `pushState`, and a
  // navigation that ends without moving it.
  $effect(() => {
    beneath = { loaded: page.url.href, href: readStanding() };
    void navigating.to;
    untrack(settle);
  });
  // SvelteKit refuses a move until it has started, in the task that hydrates.
  onMount(() => {
    const timer = setTimeout(() => {
      isStarted = true;
      if (own !== null && own === asked) send(own);
    });
    return () => {
      clearTimeout(timer);
      if (asked === own) asked = null;
    };
  });

  return createWindowNavigation({
    platform: {
      getLocation: readUrl,
      navigate(url, options) {
        // Over a move still loading its rows, this one has to load them.
        const isLoaded =
          "keepsQuery" in (options ?? {}) &&
          (options as { keepsQuery?: boolean }).keepsQuery === true &&
          (asked === null || asked.isLoaded);
        if (import.meta.env.VITE_KEPT === "skip" && isLoaded) return;
        const move: Move = {
          isLoaded,
          href: new URL(url, readUrl()).href,
          // The move that overtakes a lost push is the push.
          isPush:
            options?.replace !== true ||
            (asked !== null && asked.isPush && isLost(asked)),
          status: "held",
        };
        asked = move;
        own = move;
        tell();
        if (isStarted) send(move);
      },
      subscribe(listener) {
        const hear = (): void => listener(readUrl());
        listeners.add(hear);
        return () => {
          listeners.delete(hear);
        };
      },
    },
  });
}
