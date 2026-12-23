/**
 * Regression: Back shows the page it leads to, not the one just left.
 *
 * A router over the browser's Navigation API tells its subscribers of a
 * navigation as it begins, with the address it leads to, while `location`
 * still names the page being left. The window adapter dropped the address it
 * was handed and read `location`, so Back and a plain link put the old query
 * in force under the new address. The adapter now waits for the browser to
 * say the address moved, and leaves alone a navigation that never lands. A
 * table the router mounts while `location` lags behind the browser's current
 * entry, as in Firefox, takes the entry's address and writes nothing until
 * `location` names it.
 */

import { createNavigationAdapter } from "@canonical/router-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createWindowNavigation } from "../../lib/navigation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

/** A machines page's address, its query spelled in full. */
const spellPage = (search: string): string =>
  `https://pragma.test/machines?q=${search}&page=1&size=50`;

/** What the browser says of a navigation as it begins, its address ahead. */
const buildNavigateEvent = (navigationType: string, url: string) => ({
  navigationType,
  destination: { url },
  canIntercept: true,
  hashChange: false,
  downloadRequest: null,
  intercept: () => {},
});

type NavigateListener = (event: ReturnType<typeof buildNavigateEvent>) => void;

/** A frame with the Navigation API, whose navigations land when told to. */
const stubFrame = (start: string) => {
  let href = start;
  const writes: string[] = [];
  const listeners = new Map<string, Set<NavigateListener>>();
  const listListeners = (type: string): Set<NavigateListener> => {
    const held = listeners.get(type) ?? new Set();
    listeners.set(type, held);
    return held;
  };
  /** The browser starts a navigation: Back, or a plain link. */
  const begin = (type: "traverse" | "push", url: string): void => {
    frame.navigation.transition = {};
    for (const listener of [...listListeners("navigate")]) {
      listener(buildNavigateEvent(type, url));
    }
  };
  /** The browser is on the new entry, as Firefox says before `location` does. */
  const enter = (url: string): void => {
    begin("traverse", url);
    frame.navigation.currentEntry = { url };
  };
  /** The address moves, and the browser says so. */
  const land = (url: string): void => {
    href = url;
    frame.navigation.currentEntry = { url };
    for (const listener of [...listListeners("currententrychange")]) {
      listener(buildNavigateEvent("", url));
    }
  };
  const frame = {
    navigation: {
      currentEntry: { url: start },
      transition: null as object | null,
      addEventListener: (type: string, listener: NavigateListener) => {
        listListeners(type).add(listener);
      },
      removeEventListener: (type: string, listener: NavigateListener) => {
        listListeners(type).delete(listener);
      },
      navigate: (url: string): undefined => {
        const target = new URL(url, href).href;
        writes.push(target);
        begin("push", target);
        land(target);
      },
    },
    location: {
      get href() {
        return href;
      },
    },
  };
  vi.stubGlobal("window", frame);
  return { frame, writes, begin, enter, land };
};

/** A table over a router's adapter, mounted at once or as a page appears. */
const createHarness = (
  start = spellPage("one"),
  prepare: (browser: ReturnType<typeof stubFrame>) => void = () => {},
) => {
  const browser = stubFrame(start);
  prepare(browser);
  const navigation = createWindowNavigation({
    platform: createNavigationAdapter(browser.frame),
  });
  // Another part of the page, which hears the address before the table does.
  navigation.subscribe(() => {});
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({ search: { fields: ["name"] } }),
    }).source,
    navigation,
  });
  const release = provider.observe();
  return {
    ...browser,
    provider,
    release,
    readSearch: () => provider.store.query.state.get().slice.search,
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("regression 0131 — Back under a Navigation API router showed the page just left", () => {
  it("shows the query Back leads to, once the address moved", () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("traverse", spellPage("zero"));
    expect(readSearch()).toBe("one");
    land(spellPage("zero"));
    expect(readSearch()).toBe("zero");
    expect(writes).toEqual([]);
  });

  it("spells a short address in full only after it landed", () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("push", "https://pragma.test/machines?q=zero");
    expect(writes).toEqual([]);
    land("https://pragma.test/machines?q=zero");
    expect(readSearch()).toBe("zero");
    expect(writes).toEqual([spellPage("zero")]);
  });

  it("leaves the query alone for a link to another page", () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("push", "https://pragma.test/images?q=gone");
    land("https://pragma.test/images?q=gone");
    expect(readSearch()).toBe("one");
    expect(writes).toEqual([]);
  });

  it("follows no navigation that was cancelled, nor one overtaken", () => {
    const { begin, land, provider, readSearch } = createHarness();
    begin("traverse", spellPage("zero"));
    provider.store.query.setSearch("two");
    expect(readSearch()).toBe("two");
    begin("traverse", spellPage("zero"));
    begin("push", spellPage("over"));
    land(spellPage("over"));
    expect(readSearch()).toBe("over");
  });

  it("follows Back to its own page from another, and a link back to it", () => {
    const { begin, land, readSearch } = createHarness();
    begin("push", "https://pragma.test/machines/7");
    land("https://pragma.test/machines/7");
    begin("traverse", spellPage("zero"));
    land(spellPage("zero"));
    expect(readSearch()).toBe("zero");
    begin("push", "https://pragma.test/machines/7");
    land("https://pragma.test/machines/7");
    begin("push", spellPage("over"));
    land(spellPage("over"));
    expect(readSearch()).toBe("over");
  });

  it("shows the page it is mounted for before `location` names it", () => {
    const left = "https://pragma.test/machines/7";
    const { begin, land, readSearch, writes } = createHarness(left, (browser) =>
      browser.enter("https://pragma.test/machines?q=zero"),
    );
    expect(readSearch()).toBe("zero");
    expect(writes).toEqual([]);
    land("https://pragma.test/machines?q=zero");
    expect(readSearch()).toBe("zero");
    // Spelled in full only now, over its own page.
    expect(writes).toEqual([spellPage("zero")]);
    // Back to that page is followed from another.
    begin("push", left);
    land(left);
    begin("traverse", spellPage("one"));
    land(spellPage("one"));
    expect(readSearch()).toBe("one");
  });

  it("lets the address win over a command given before `location` names it", () => {
    const { land, provider, readSearch, writes } = createHarness(
      "https://pragma.test/machines/7",
      (browser) => browser.enter(spellPage("zero")),
    );
    provider.store.query.setSearch("two");
    provider.store.query.navigateWindow({ page: 3, cursor: null });
    land(spellPage("zero"));
    expect(readSearch()).toBe("zero");
    expect(provider.store.query.state.get().window.page).toBe(1);
    expect(writes).toEqual([]);
    // Nothing of them is left for the next command to write.
    provider.store.query.navigateWindow({ page: 2, cursor: null });
    expect(writes).toEqual([
      "https://pragma.test/machines?q=zero&page=2&size=50",
    ]);
  });

  it("follows Back again after the page it was mounted for was overtaken", () => {
    const { begin, land, readSearch } = createHarness(
      "https://pragma.test/machines/7",
      (browser) => browser.enter(spellPage("zero")),
    );
    begin("push", "https://pragma.test/images?q=gone");
    land("https://pragma.test/images?q=gone");
    expect(readSearch()).toBe("zero");
    begin("traverse", spellPage("one"));
    land(spellPage("one"));
    expect(readSearch()).toBe("one");
  });

  it("hears nothing more once released", () => {
    const { begin, land, readSearch, release } = createHarness();
    begin("traverse", spellPage("zero"));
    release();
    land(spellPage("zero"));
    expect(readSearch()).toBe("one");
  });
});
