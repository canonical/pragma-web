/**
 * Regression: Back shows the page it leads to, not the one just left.
 *
 * A router over the browser's Navigation API tells its subscribers of a
 * navigation as it begins, with the address it leads to, while `location`
 * still names the page being left. The window adapter dropped the address it
 * was handed and read `location`, so Back and a plain link put the old query
 * in force under the new address. The router's adapter now says with each
 * such navigation when the address has moved, and the window adapter hears
 * it only then, and never for a navigation that does not land.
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
    for (const listener of [...listListeners("navigate")]) {
      listener(buildNavigateEvent(type, url));
    }
  };
  /** The address moves, the browser says so, and who waited has heard. */
  const land = async (url: string): Promise<void> => {
    href = url;
    frame.navigation.currentEntry = { url };
    for (const listener of [...listListeners("currententrychange")]) {
      listener(buildNavigateEvent("", url));
    }
    await Promise.resolve();
  };
  /** The browser gives the navigation under way up. */
  const cancel = async (): Promise<void> => {
    for (const listener of [...listListeners("navigateerror")]) {
      listener(buildNavigateEvent("", href));
    }
    await Promise.resolve();
  };
  const frame = {
    navigation: {
      currentEntry: { url: start },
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
        void land(target);
      },
    },
    location: {
      get href() {
        return href;
      },
    },
  };
  vi.stubGlobal("window", frame);
  return { frame, writes, begin, land, cancel };
};

/** A table over a router's adapter. */
const createHarness = () => {
  const browser = stubFrame(spellPage("one"));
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
  it("shows the query Back leads to, once the address moved", async () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("traverse", spellPage("zero"));
    await Promise.resolve();
    expect(readSearch()).toBe("one");
    await land(spellPage("zero"));
    expect(readSearch()).toBe("zero");
    expect(writes).toEqual([]);
  });

  it("spells a short address in full only after it landed", async () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("push", "https://pragma.test/machines?q=zero");
    await Promise.resolve();
    expect(writes).toEqual([]);
    await land("https://pragma.test/machines?q=zero");
    expect(readSearch()).toBe("zero");
    expect(writes).toEqual([spellPage("zero")]);
  });

  it("leaves the query alone for a link to another page", async () => {
    const { begin, land, readSearch, writes } = createHarness();
    begin("push", "https://pragma.test/images?q=gone");
    await land("https://pragma.test/images?q=gone");
    expect(readSearch()).toBe("one");
    expect(writes).toEqual([]);
  });

  it("follows no navigation that was cancelled, nor one overtaken", async () => {
    const { begin, land, cancel, provider, readSearch } = createHarness();
    begin("traverse", spellPage("zero"));
    await cancel();
    expect(readSearch()).toBe("one");
    begin("traverse", spellPage("zero"));
    provider.store.query.setSearch("two");
    expect(readSearch()).toBe("two");
    begin("traverse", spellPage("zero"));
    begin("push", spellPage("over"));
    await land(spellPage("over"));
    expect(readSearch()).toBe("over");
  });

  it("follows Back to its own page from another, and a link back to it", async () => {
    const { begin, land, readSearch } = createHarness();
    begin("push", "https://pragma.test/machines/7");
    await land("https://pragma.test/machines/7");
    begin("traverse", spellPage("zero"));
    await land(spellPage("zero"));
    expect(readSearch()).toBe("zero");
    begin("push", "https://pragma.test/machines/7");
    await land("https://pragma.test/machines/7");
    begin("push", spellPage("over"));
    await land(spellPage("over"));
    expect(readSearch()).toBe("over");
  });

  it("hears nothing more once released", async () => {
    const { begin, land, readSearch, release } = createHarness();
    begin("traverse", spellPage("zero"));
    release();
    await land(spellPage("zero"));
    expect(readSearch()).toBe("one");
  });
});
