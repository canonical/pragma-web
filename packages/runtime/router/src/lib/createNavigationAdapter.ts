import type { PlatformAdapter, PlatformNavigateOptions } from "./types.js";

interface NavigationResultLike {
  readonly committed?: Promise<unknown>;
  readonly finished?: Promise<unknown>;
}

interface NavigationLike {
  readonly currentEntry: { readonly url: string | null } | null;
  navigate(
    url: string,
    options?: { history?: "push" | "replace" },
  ): NavigationResultLike | undefined;
  addEventListener(
    type: "navigate",
    listener: (event: NavigateEventLike) => void,
  ): void;
  addEventListener(
    type: "currententrychange" | "navigateerror",
    listener: () => void,
  ): void;
  removeEventListener(
    type: "navigate",
    listener: (event: NavigateEventLike) => void,
  ): void;
  removeEventListener(
    type: "currententrychange" | "navigateerror",
    listener: () => void,
  ): void;
}

interface NavigateEventLike {
  readonly navigationType: string;
  readonly destination: { readonly url: string };
  readonly canIntercept: boolean;
  readonly hashChange: boolean;
  readonly downloadRequest: string | null;
  intercept(options?: NavigationInterceptOptionsLike): void;
}

interface NavigationInterceptOptionsLike {
  readonly handler?: () => void | Promise<void>;
  readonly focusReset?: "after-transition" | "manual";
  readonly scroll?: "after-transition" | "manual";
}

interface NavigationWindowLike {
  readonly navigation: NavigationLike;
  readonly location: { readonly href: string };
}

/**
 * Intentional no-op `.catch()` handler for the Navigation API's transition
 * promises.
 *
 * `navigation.navigate()` returns a `{ committed, finished }` promise pair;
 * either can reject when a navigation is superseded, aborted, or immediately
 * cancelled.  Those rejections are harmless to the router — subscribers were
 * already notified and a superseding navigation carries its own notification —
 * so this handler only prevents unhandled promise rejections without
 * swallowing errors that matter.
 */
function ignoreNavigationTransitionError(_error: unknown): void {}

/**
 * An address without its fragment directive, the part of the hash from
 * `:~:` on that a text-fragment link carries (`#:~:text=detail`).
 *
 * The directive tells the browser what to highlight and is no part of the
 * address a page reads: `location` never shows it. The Navigation API's
 * entries and destinations may keep it, as they do in Chromium, so every
 * address taken from them is read through here. A hash left empty goes too,
 * as `location` has none.
 */
function withoutFragmentDirective(href: string): string {
  const hashAt = href.indexOf("#");
  const directiveAt = hashAt === -1 ? -1 : href.indexOf(":~:", hashAt);

  if (directiveAt === -1) {
    return href;
  }

  return href.slice(0, directiveAt === hashAt + 1 ? hashAt : directiveAt);
}

function getDefaultNavigationWindow(): NavigationWindowLike {
  const win = globalThis as { window?: NavigationWindowLike };

  if (!win.window || !("navigation" in win.window)) {
    throw new Error(
      "Navigation adapter requires a window with the Navigation API.",
    );
  }

  return win.window;
}

/**
 * Create a Navigation API adapter using `window.navigation`.
 *
 * A navigation the browser starts (Back, Forward, a plain link) is told to
 * subscribers as it begins, while the address still names the page being
 * left, so its route can load at once. Each such notice carries the `moved`
 * promise of `PlatformAdapter.subscribe`, which says when the address names
 * the new page, or that it never will.
 *
 * The address is the one the browser's current entry names. `location` may
 * trail it for a moment of a navigation, as it does in Firefox on Back, and
 * a page shown by then would otherwise be read under the address just left.
 * An entry opened by a text-fragment link is read without its directive, as
 * `location` reads.
 */
export default function createNavigationAdapter(
  navigationWindow: NavigationWindowLike = getDefaultNavigationWindow(),
): PlatformAdapter {
  const subscribers = new Set<
    (location: string | URL, moved?: Promise<boolean>) => void
  >();
  const navigation = navigationWindow.navigation;
  /** The navigation told to subscribers whose address has not moved yet. */
  let awaited: {
    readonly href: string;
    readonly settle: (moved: boolean) => void;
  } | null = null;
  let trackedLoad: Promise<void> | null = null;
  /** True while this adapter's own `navigate()` is calling the Navigation
   * API, whose `navigate` event fires synchronously inside that call. */
  let navigatingForRouter = false;

  /** The address the current entry names, or `location`'s without one. */
  function readHref(): string {
    return withoutFragmentDirective(
      navigation.currentEntry?.url ?? navigationWindow.location.href,
    );
  }

  function getLocation(): URL {
    return new URL(readHref());
  }

  function notify(
    location: URL = getLocation(),
    moved?: Promise<boolean>,
  ): void {
    for (const subscriber of subscribers) {
      subscriber(new URL(location.href), moved);
    }
  }

  /** Say whether the awaited navigation's address moved, once. */
  function settleAwaited(moved: boolean): void {
    const settled = awaited;

    awaited = null;
    settled?.settle(moved);
  }

  /** The browser's current entry changed: the address may now have moved. */
  function handleEntryChange(): void {
    if (awaited?.href === readHref()) {
      settleAwaited(true);
    }
  }

  /** The browser gave a navigation up: cancelled, or cut off by another. */
  function handleNavigateError(): void {
    settleAwaited(false);
  }

  function handleNavigate(event: NavigateEventLike): void {
    if (
      !event.canIntercept ||
      event.hashChange ||
      event.downloadRequest !== null
    ) {
      return;
    }

    // A navigation still awaited is overtaken by this one.
    settleAwaited(false);

    // Intercept all same-origin navigations to prevent full page reloads.
    // The router handles the URL update and re-render internally.  The
    // handler hands the browser the router's in-flight load (tracked via
    // trackLoad below), so native loading UI reflects the navigation.  It
    // reads trackedLoad at call time — the router tracks the load
    // synchronously during the navigate event (via notify() here, or right
    // after its own navigation.navigate() call), and intercept handlers run
    // on a later microtask.  A failed load still commits router state, so
    // the handler never rejects — it must not mark the browser navigation
    // as failed.
    //
    // A navigation the router asked for leaves scroll and focus to the
    // router.  Left to the browser, an intercepted push or replace scrolls
    // to the top and moves focus to <body> once the handler settles — also
    // for `setSearchParams()`, where the router deliberately leaves the
    // reader where they are — and would repeat what the router's own
    // ScrollManager and FocusManager already did for a real navigation.
    // That also matches the History API adapter, where the browser does
    // neither.  Navigations the browser starts (back/forward, reload, a link
    // the router did not start) keep the browser's defaults.
    event.intercept({
      handler: () =>
        Promise.resolve(trackedLoad).then(
          () => undefined,
          ignoreNavigationTransitionError,
        ),
      ...(navigatingForRouter
        ? { focusReset: "manual", scroll: "manual" }
        : undefined),
    });

    // Notify for every navigation the router did not start itself, so a
    // plain link, Back/Forward or a reload loads its route.  The event's
    // destination is the address being navigated to: the current entry still
    // names the page being left during the event, so the notice carries a
    // promise of the address moving, kept by the browser's
    // `currententrychange` and broken by its `navigateerror`.  A reload, or
    // a link to the address already shown, has nowhere to move.  A
    // navigation the router asked for is notified by navigate() after
    // navigation.navigate() returns, when the current entry already names the
    // destination.
    if (navigatingForRouter) {
      return;
    }

    const destination = new URL(
      withoutFragmentDirective(event.destination.url),
    );

    if (destination.href === readHref()) {
      notify(destination);
      return;
    }

    notify(
      destination,
      new Promise<boolean>((settle) => {
        awaited = { href: destination.href, settle };
      }),
    );
  }

  return {
    getLocation() {
      return getLocation();
    },
    navigate(url, navigationOptions?: PlatformNavigateOptions) {
      navigatingForRouter = true;

      let result: NavigationResultLike | undefined;

      try {
        result = navigation.navigate(url, {
          history: navigationOptions?.replace ? "replace" : "push",
        });
      } finally {
        navigatingForRouter = false;
      }

      result?.committed?.catch(ignoreNavigationTransitionError);
      result?.finished?.catch(ignoreNavigationTransitionError);

      notify();
    },
    trackLoad(load) {
      trackedLoad = load;
    },
    subscribe(callback) {
      const shouldAttachListener = subscribers.size === 0;

      subscribers.add(callback);

      if (shouldAttachListener) {
        navigation.addEventListener("navigate", handleNavigate);
        navigation.addEventListener("currententrychange", handleEntryChange);
        navigation.addEventListener("navigateerror", handleNavigateError);
      }

      return () => {
        subscribers.delete(callback);

        if (subscribers.size === 0) {
          navigation.removeEventListener("navigate", handleNavigate);
          navigation.removeEventListener(
            "currententrychange",
            handleEntryChange,
          );
          navigation.removeEventListener("navigateerror", handleNavigateError);
          // Nothing is heard any more, so nothing awaited can still land.
          settleAwaited(false);
        }
      };
    },
  };
}
