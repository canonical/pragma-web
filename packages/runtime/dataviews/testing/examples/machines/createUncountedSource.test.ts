import { describe, expect, it } from "vitest";
import {
  DEFAULT_WINDOW,
  type Source,
  type SourceDelivery,
  type SourceRequest,
} from "../../../src/lib/index.js";
import createFailingSource from "./createFailingSource.js";
import createUncountedSource from "./createUncountedSource.js";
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

describe("createUncountedSource", () => {
  it("declares no count, and answers none", () => {
    const source = createUncountedSource();
    expect(source.capabilities.counts).toEqual({
      pageable: "unknown",
      matched: "unknown",
    });
    const [delivery] = listDeliveries(source);
    expect(delivery).toMatchObject({
      status: "succeeded",
      page: {
        counts: {
          pageable: { kind: "unknown" },
          matched: { kind: "unknown" },
        },
      },
    });
    expect(source.readDelivery(request)).toEqual(delivery);
  });

  it("passes a delivery that is not a page through as it is", () => {
    expect(
      listDeliveries(createUncountedSource(createFailingSource())),
    ).toEqual(listDeliveries(createFailingSource()));
    expect(
      createUncountedSource(createFailingSource()).readDelivery(request),
    ).toBeNull();
  });
});
