import { describe, expect, it } from "vitest";
import {
  DEFAULT_WINDOW,
  type Source,
  type SourceDelivery,
  type SourceRequest,
} from "../../../src/lib/index.js";
import createPendingSource from "./createPendingSource.js";
import type { Machine } from "./types.js";

const request: SourceRequest = {
  requestId: "r-1",
  slice: { filter: [], search: null, sort: [], group: [] },
  window: DEFAULT_WINDOW,
  facets: [],
  refresh: false,
};

/** Every delivery one execution makes, in order. */
const listDeliveries = (
  source: Source<Machine>,
): readonly SourceDelivery<Machine>[] => {
  const delivered: SourceDelivery<Machine>[] = [];
  source.execute(request, (delivery) => {
    delivered.push(delivery);
  });
  return delivered;
};

describe("createPendingSource", () => {
  it("never answers", () => {
    expect(listDeliveries(createPendingSource())).toEqual([]);
  });

  it("stops without an answer", () => {
    const stop = createPendingSource().execute(request, () => {});
    expect(stop()).toBeUndefined();
  });

  it("holds nothing", () => {
    expect(createPendingSource().readDelivery(request)).toBeNull();
  });
});
