/**
 * Regression: a followed link's refused filter withholds the query rather
 * than run a wider one.
 *
 * Before the fix, the decoder left a refused clause out of the slice and the
 * provider adopted what remained, so `?status=melted` asked the source for
 * every record, unfiltered. The refusal reached only `issues`, and the table
 * drew the wider rows as if they answered the link. Now a refused filter or
 * search withholds the whole query: no request is sent while it stands, and
 * the status says the link could not be followed.
 */

import { describe, expect, it } from "vitest";
import {
  createManualSource,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { resolveDisplayStatus } from "../../lib/display/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cpu", kind: "number" },
  ],
});

/** A provider over a link, with the calls its source receives. */
const follow = (params: string) => {
  const { source, calls } = createManualSource({
    capabilities: declare({
      filter: { status: ["isAny"], cpu: ["gte"] },
      sort: declareSort(["cpu"]),
    }),
  });
  const navigation = createMemoryNavigation({ params });
  const provider = createDataViewsProvider({
    collection: machines,
    source,
    navigation,
  });
  return { provider, navigation, calls };
};

describe("regression 0123 — a refused link clause widened the query", () => {
  it("asks the source for nothing, and says why", () => {
    const { provider, calls } = follow("status=melted");
    const release = provider.observe();
    expect(calls).toHaveLength(0);
    expect(
      resolveDisplayStatus(
        provider.store.query.state.get(),
        provider.store.answer.state.get(),
      ),
    ).toEqual({
      status: "refused",
      reason: '"melted" is not an option of "status"',
    });
    release();
  });

  it("withholds a filter on a field the collection no longer declares", () => {
    const { provider, calls } = follow("memory__gte=4");
    const release = provider.observe();
    expect(calls).toHaveLength(0);
    expect(provider.store.query.state.get().refused).toEqual([
      {
        parameter: "memory__gte",
        field: "memory",
        code: "undeclared-field",
        reason: '"memory" is not a field of this collection',
      },
    ]);
    release();
  });

  it("carries the refused clause through a sort, and runs once it is cleared", () => {
    const { provider, navigation, calls } = follow("status=melted");
    const release = provider.observe();
    provider.store.query.setSort([{ field: "cpu", direction: "desc" }]);
    // Changing the sort does not quietly drop what was refused.
    expect(navigation.read().get("status")).toBe("melted");
    expect(calls).toHaveLength(0);
    readProviderHost(provider).reset();
    expect(navigation.read().has("status")).toBe(false);
    expect(calls).toHaveLength(1);
    expect(calls.at(0)?.request.slice.filter).toEqual([]);
    release();
  });
});
