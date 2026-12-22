/** The core's `createLoadedSource`, fed as a `load` function feeds it. */
import {
  createDataViewsProvider,
  createLoadedSource,
  createMemoryNavigation,
  type DataViewsProvider,
} from "@canonical/dataviews-core";
import { describe, expect, it, vi } from "vitest";
import { type Machine, machines } from "../types/api/examples/machines.js";
import readMachines, { capabilities } from "./readMachines.js";

type Fields = (typeof machines)["schema"]["fields"];
type Commands = DataViewsProvider<Fields, Machine>["store"]["query"];

const PARAMS = "page=1&size=5";
/** What `load` sends for an address, through JSON as Kit's data goes. */
const load = (params: string) =>
  JSON.parse(JSON.stringify(readMachines(params))) as ReturnType<
    typeof readMachines
  >;
const settle = async () => {
  for (let turn = 0; turn < 4; turn += 1) {
    await new Promise((resolve) => setTimeout(resolve));
  }
};
const setUp = (reload?: () => Promise<unknown>) => {
  const navigation = createMemoryNavigation({ params: PARAMS });
  const source = createLoadedSource<Machine>({
    capabilities,
    loaded: load(PARAMS),
    reload,
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation,
  });
  const read = () => provider.store.answer.state.get();
  /** Run `load` for the address as it stands, and hand its answer over. */
  const land = () => source.accept(load(navigation.read().toString()));
  return { source, provider, read, land, navigation };
};

describe("the page load hands over", () => {
  it("is drawn on the server and in the browser, without a reload", async () => {
    const reload = vi.fn(async () => {});
    const { provider, read } = setUp(reload);
    expect(read().rows.ids).toEqual([]);
    provider.refresh();
    expect(read().rows.ids).toHaveLength(5);
    provider.observe();
    await settle();
    expect(read().pendingRequestId).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });

  const FAILED = {
    field: "status",
    operator: "isAny",
    operands: ["failed"],
  } as const;
  const NAMED = {
    field: "name",
    operator: "contains",
    operands: ["1"],
  } as const;
  const cases: readonly [string, (query: Commands) => void][] = [
    [
      "status, then name",
      (query) => {
        query.setPredicate(FAILED);
        query.setPredicate(NAMED);
      },
    ],
    [
      "name, then status",
      (query) => {
        query.setPredicate(NAMED);
        query.setPredicate(FAILED);
      },
    ],
    [
      "running, then failed",
      (query) =>
        query.setPredicate({ ...FAILED, operands: ["running", "failed"] }),
    ],
    [
      "failed, then running",
      (query) =>
        query.setPredicate({ ...FAILED, operands: ["failed", "running"] }),
    ],
    [
      "a filter, two sorts and a page",
      (query) => {
        query.setPredicate(FAILED);
        query.setSort([
          { field: "status", direction: "asc" },
          { field: "name", direction: "desc" },
        ]);
        query.navigateWindow({ page: 2, size: 5, cursor: null });
      },
    ],
  ];
  it.each(cases)("answers whatever the order: %s", (_name, edit) => {
    const { provider, read, land, navigation } = setUp();
    provider.observe();
    edit(provider.store.query);
    expect(read().pendingRequestId).not.toBeNull();
    land();
    expect(read().pendingRequestId).toBeNull();
    expect(read().rows.ids).toEqual(
      load(navigation.read().toString()).page.rows.map(({ id }) => id),
    );
  });

  it("answers page 99 with the last page, under the query it was asked", () => {
    const { source, provider, read, navigation } = setUp();
    provider.observe();
    provider.store.query.navigateWindow({ page: 99, size: 5, cursor: null });
    const asked = load(navigation.read().toString());
    const last = load("page=12&size=5");
    // The mistake: the corrected page as the question. It matches nothing.
    source.accept(last);
    expect(read().pendingRequestId).not.toBeNull();
    source.accept({ query: asked.query, page: last.page });
    expect(read().pendingRequestId).toBeNull();
    expect(read().rows.ids).toEqual(last.page.rows.map(({ id }) => id));
  });

  it("drops a page that is late", () => {
    const { source, provider, read } = setUp();
    provider.observe();
    for (const page of [2, 3]) {
      provider.store.query.navigateWindow({ page, size: 5, cursor: null });
    }
    source.accept(load("page=2&size=5"));
    expect(read().pendingRequestId).not.toBeNull();
    source.accept(load("page=3&size=5"));
    expect(read().pendingRequestId).toBeNull();
  });
});

describe("a refresh", () => {
  it("loads again, and ends with the page that came", async () => {
    const answer: { land?: () => void } = {};
    const { provider, read, land } = setUp(async () => answer.land?.());
    answer.land = land;
    provider.observe();
    provider.refresh();
    expect(read().pendingRequestId).not.toBeNull();
    await settle();
    expect(read().pendingRequestId).toBeNull();
    expect(read().result.status).toBe("ready");
  });

  it("ends with the rows and a failure when loading fails", async () => {
    const { provider, read } = setUp(async () => {
      throw new Error("no machines today");
    });
    provider.observe();
    provider.refresh();
    await settle();
    expect(read().pendingRequestId).toBeNull();
    expect(read().result.status).toBe("refresh-failed");
    expect(read().rows.ids).toHaveLength(5);
  });
});
