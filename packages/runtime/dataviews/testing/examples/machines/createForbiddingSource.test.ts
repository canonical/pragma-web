import { describe, expect, it } from "vitest";
import {
  DEFAULT_WINDOW,
  type Source,
  type SourceDelivery,
  type SourceRequest,
} from "../../../src/lib/index.js";
import createForbiddingSource from "./createForbiddingSource.js";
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

describe("createForbiddingSource", () => {
  it("forbids every request, saying nothing of why", () => {
    expect(listDeliveries(createForbiddingSource())).toEqual([
      { status: "forbidden", cause: null },
    ]);
  });

  it("stops once it has answered", () => {
    const stop = createForbiddingSource().execute(request, () => {});
    expect(stop()).toBeUndefined();
  });

  it("holds nothing", () => {
    expect(createForbiddingSource().readDelivery(request)).toBeNull();
  });
});
