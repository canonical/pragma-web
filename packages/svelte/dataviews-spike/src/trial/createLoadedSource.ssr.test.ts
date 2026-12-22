import {
  createDataViewsProvider,
  createMemoryNavigation,
} from "@canonical/dataviews-core";
import { describe, expect, it } from "vitest";
import { type Machine, machines } from "../types/api/examples/machines.js";
import createLoadedSource from "./createLoadedSource.js";
import readMachines, { capabilities } from "./readMachines.js";

const PARAMS = "status=failed&sort=name__desc&page=1&size=5";
const setUp = (reload?: () => void) => {
  // As a load function's data reaches the client: through JSON.
  const loaded = JSON.parse(JSON.stringify(readMachines(PARAMS)));
  const source = createLoadedSource<Machine>({
    capabilities,
    loaded,
    ...(reload ? { reload } : {}),
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation: createMemoryNavigation({ params: PARAMS }),
  });
  const read = () => provider.store.answer.state.get();
  return { source, provider, read };
};

describe("createLoadedSource", () => {
  it("draws the page it was handed, unobserved and observed", () => {
    const { provider, read } = setUp();
    // Nothing is drawn, on a server or before hydration, until it is asked.
    expect(read().rows.ids).toEqual([]);
    provider.refresh();
    expect(read().rows.ids).toHaveLength(5);
    const before = read().rows;
    provider.observe();
    expect(read().pendingRequestId).toBeNull();
    expect(read().rows.ids).toEqual(before.ids);
  });

  it("waits for the page a new query needs, and drops one that is late", () => {
    const { source, provider, read } = setUp();
    provider.observe();
    const go = (page: number) =>
      provider.store.query.navigateWindow({ page, size: 5, cursor: null });
    go(2);
    go(3);
    expect(read().pendingRequestId).not.toBeNull();
    source.accept(readMachines(PARAMS.replace("page=1", "page=2")));
    expect(read().pendingRequestId).not.toBeNull();
    const third = readMachines(PARAMS.replace("page=1", "page=3"));
    source.accept(third);
    expect(read().pendingRequestId).toBeNull();
    expect(read().rows.ids).toEqual(third.page.rows.map(({ id }) => id));
  });

  it("asks its owner again on refresh, once", () => {
    let asked = 0;
    const { source, provider, read } = setUp(() => {
      asked += 1;
    });
    provider.refresh();
    provider.observe();
    expect(asked).toBe(0);
    provider.refresh();
    expect(asked).toBe(1);
    expect(read().pendingRequestId).not.toBeNull();
    source.accept(readMachines(PARAMS));
    expect(read().pendingRequestId).toBeNull();
  });

  it("does not reload when a query is left and taken back", () => {
    let asked = 0;
    const { provider, read } = setUp(() => {
      asked += 1;
    });
    provider.observe();
    const go = (page: number) =>
      provider.store.query.navigateWindow({ page, size: 5, cursor: null });
    go(2);
    go(1);
    expect(asked).toBe(0);
    expect(read().pendingRequestId).toBeNull();
  });
});
