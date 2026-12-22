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
 * The newest move until the page has settled, and who hears one. Both are the
 * document's, so a second provider hears the first one's move at once and
 * builds on it. Only the browser writes them: a server never moves an address.
 */
let asked: Move | null = null;
const listeners = new Set<() => void>();
const tell = (): void => {
  for (const listener of [...listeners]) listener();
};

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
    tell();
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
