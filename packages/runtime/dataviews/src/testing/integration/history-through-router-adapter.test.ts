/**
 * History by transition survives the one real router adapter there is: a
 * provider over `createWindowNavigation` on `@canonical/router-core`'s
 * memory adapter, whose history stack Back and Forward walk. A search
 * replaces the entry, a sort and a page move push one, Back and Forward
 * arrive through the port and are adopted, and nothing is written back:
 * every URL the provider touches goes through the port, and the adapter's
 * own record of navigations is what says so.
 */

import { createMemoryAdapter } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import {
  createManualSource,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createWindowNavigation } from "../../lib/navigation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

const createHarness = () => {
  const adapter = createMemoryAdapter();
  adapter.navigate("/machines?tab=overview");
  /** Every navigation the adapter was asked for, with whether it replaced. */
  const navigations: (readonly [string, boolean])[] = [];
  const recorded: typeof adapter = {
    ...adapter,
    navigate(url, options) {
      navigations.push([String(url), options?.replace === true]);
      adapter.navigate(url, options);
    },
  };
  const provider = createDataViewsProvider({
    collection: machines,
    source: createManualSource({
      capabilities: declare({
        search: { fields: ["name"] },
        sort: declareSort(["cpu"]),
      }),
    }).source,
    navigation: createWindowNavigation({ platform: recorded }),
  });
  return { adapter, navigations, provider };
};

const readSearch = (adapter: ReturnType<typeof createMemoryAdapter>): string =>
  new URL(String(adapter.getLocation()), "http://localhost/").search;

describe("history through the router adapter", () => {
  it("replaces for a search, pushes for a sort and a page, keeping the host's parameter", () => {
    const { navigations, provider } = createHarness();
    const release = provider.observe();
    navigations.length = 0;
    provider.store.query.setSearch("ya");
    provider.store.query.setSearch("yak");
    provider.store.query.setSort([{ field: "cpu", direction: "desc" }]);
    provider.store.query.navigateWindow({ page: 2 });
    expect(navigations).toEqual([
      ["/machines?tab=overview&q=ya&page=1&size=50", true],
      ["/machines?tab=overview&q=yak&page=1&size=50", true],
      ["/machines?tab=overview&q=yak&sort=cpu__desc&page=1&size=50", false],
      ["/machines?tab=overview&q=yak&sort=cpu__desc&page=2&size=50", false],
    ]);
    release();
  });

  it("adopts Back and Forward through the adapter and writes nothing back", () => {
    const { adapter, navigations, provider } = createHarness();
    const release = provider.observe();
    provider.store.query.setSearch("yak");
    provider.store.query.setSort([{ field: "cpu", direction: "desc" }]);
    provider.store.query.navigateWindow({ page: 2 });
    navigations.length = 0;

    // Back: the entry before the page move, with the sort still in force.
    adapter.back();
    expect(readSearch(adapter)).toBe(
      "?tab=overview&q=yak&sort=cpu__desc&page=1&size=50",
    );
    expect(provider.store.query.state.get().window.page).toBe(1);
    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "cpu", direction: "desc" },
    ]);

    // Back again: before the sort. The typing never left an entry of its
    // own, so this is the entry the reader arrived on, with the search
    // replaced into it.
    adapter.back();
    expect(readSearch(adapter)).toBe("?tab=overview&q=yak&page=1&size=50");
    expect(provider.store.query.state.get().slice.sort).toEqual([]);
    expect(provider.store.query.state.get().slice.search).toBe("yak");

    // Forward, twice: the same entries, adopted again.
    adapter.forward();
    adapter.forward();
    expect(provider.store.query.state.get().window.page).toBe(2);
    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "cpu", direction: "desc" },
    ]);
    // Adopted through the port's subscribe, and never written back.
    expect(navigations).toEqual([]);
    release();
  });
});
