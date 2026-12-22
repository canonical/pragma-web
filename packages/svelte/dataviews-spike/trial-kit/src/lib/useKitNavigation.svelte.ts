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
  /** Held until SvelteKit starts, under way, or answered by `goto`. */
  status: "held" | "sent" | "ended";
};

/**
 * The newest move, until the page has settled. One for the document, so a
 * second provider builds on what the first one asked for. Only the browser
 * writes it: a server never moves an address.
 */
let asked: Move | null = null;

/**
 * The address as SvelteKit 3 moves it. Called while a component initialises;
 * the server reads the request's address.
 */
export default function useKitNavigation({
  shallow = false,
}: {
  /** Move the address without running `load` again: the source fetches. */
  readonly shallow?: boolean | undefined;
} = {}): NavigationAdapter {
  const listeners = new Set<(location: string | URL) => void>();
  /** The newest move this adapter made. */
  let own: Move | null = null;
  let isStarted = false;
  let standing = page.url.href;

  /**
   * Where the page stands. Its shallow address counts only for an adapter that
   * writes one, and only on the page's own path: a photo opened over the list
   * is not the list's address.
   */
  const readStanding = (): string => {
    const over = page.shallow?.url;
    if (!shallow || over === undefined) standing = page.url.href;
    else if (over.pathname === page.url.pathname) standing = over.href;
    return standing;
  };
  const readUrl = (): string => untrack(() => asked?.href ?? readStanding());

  /** Tell the core where the page stands, once nothing is under way. */
  const settle = (): void => {
    if (navigating.to !== null) return;
    if (asked !== null && asked.status !== "ended") return;
    asked = null;
    for (const listener of [...listeners]) listener(readUrl());
  };
  const send = (move: Move): void => {
    move.status = "sent";
    const end = (): void => {
      move.status = "ended";
      if (asked === move) settle();
    };
    // Refused by the page or overtaken by another, it ends all the same.
    goto(move.href, { replace: !move.isPush, reset: false, shallow }).then(
      end,
      end,
    );
  };
  /** Whether a move adds no history entry once another one overtakes it. */
  const isLost = (move: Move): boolean =>
    move.status === "held" || (!shallow && move.href !== untrack(readStanding));

  // Every way the address moves shows here: a link, Back, `pushState`, and a
  // navigation that ends without moving it.
  $effect(() => {
    readStanding();
    navigating.to;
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
        const move: Move = {
          href: new URL(url, readUrl()).href,
          // The move that overtakes a lost push is the push.
          isPush:
            options?.replace !== true ||
            (asked !== null && asked.isPush && isLost(asked)),
          status: "held",
        };
        asked = move;
        own = move;
        if (isStarted) send(move);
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
