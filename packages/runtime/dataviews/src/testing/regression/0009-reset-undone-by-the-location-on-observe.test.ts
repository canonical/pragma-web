/**
 * Regression: a reset nothing observed must survive the next observation.
 *
 * Before the fix, a reset while no observer held the provider wrote nothing
 * to the location — no port was running — so the URL kept the query from
 * before, and the next observer adopted it: the generation had moved, the
 * seed had been published, and the old sort came straight back.
 */

import { describe, expect, it } from "vitest";
import {
  createManualSource,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "cpu", kind: "number" }],
});

describe("regression 0009 — a reset nothing observed wins over the location", () => {
  it("writes the query reset to, to the location on the next observe instead of adopting the old query", () => {
    const navigation = createMemoryNavigation();
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ sort: declareSort(["cpu"]) }),
      }).source,
      navigation,
    });
    const first = provider.observe();
    provider.store.query.setSort([{ field: "cpu", direction: "desc" }]);
    expect(navigation.read().getAll("sort")).toEqual(["cpu__desc"]);
    first();

    readProviderHost(provider).reset();
    const second = provider.observe();
    expect(provider.store.query.state.get().slice.sort).toEqual([]);
    expect(navigation.read().getAll("sort")).toEqual([]);
    second();
  });
});
