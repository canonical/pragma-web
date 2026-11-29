/**
 * Regression: an ordering that spells one field twice must be the same
 * request as the ordering that spells it once.
 *
 * Before the fix, `sort=cpu__asc&sort=cpu__desc` survived canonicalization,
 * a `setSort` command and a decode: the coordinator held both terms, the
 * fingerprint differed from `[cpu asc]`, a source with a one-term limit
 * refused it as two terms, and the location was written back with both.
 */

import { describe, expect, it } from "vitest";
import {
  createManualSource,
  declare,
  declareSort,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createQueryCoordinator } from "../../lib/coordinator/index.js";
import { createMemoryNavigation } from "../../lib/navigation/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import {
  DEFAULT_WINDOW,
  EMPTY_SLICE,
  type SortTerm,
} from "../../lib/query/index.js";
import { listQueryRefusals } from "../../lib/source/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "cpu", kind: "number" },
    { field: "name", kind: "text" },
  ],
});

const once: readonly SortTerm[] = [{ field: "cpu", direction: "asc" }];
const twice: readonly SortTerm[] = [
  { field: "cpu", direction: "asc" },
  { field: "cpu", direction: "desc" },
];

describe("regression 0001 — a repeated sort field keeps one request identity", () => {
  it("holds the ordering a command respells as the ordering it means", () => {
    const coordinator = createQueryCoordinator({
      start: {
        slice: { ...EMPTY_SLICE, sort: [{ field: "name", direction: "asc" }] },
      },
    });
    coordinator.dispatch({ kind: "setSort", sort: twice });
    expect(coordinator.state.slice.sort).toEqual(once);
  });

  it("issues no new request for the respelling of the ordering in force", () => {
    const coordinator = createQueryCoordinator({
      start: { slice: { ...EMPTY_SLICE, sort: once } },
    });
    coordinator.refresh();
    const result = coordinator.dispatch({ kind: "setSort", sort: twice });
    expect(result.status).toBe("accepted");
    expect(result.requestId).toBeNull();
  });

  it("counts the field once against a source's term limit", () => {
    expect(
      listQueryRefusals(declare({ sort: declareSort(["cpu"], 1) }), {
        slice: { ...EMPTY_SLICE, sort: twice },
        window: DEFAULT_WINDOW,
      }),
    ).toEqual([]);
  });

  it("adopts a respelled location as the ordering it means and writes it back once", () => {
    const navigation = createMemoryNavigation({
      params: "sort=cpu__asc&sort=cpu__desc",
    });
    const provider = createDataViewsProvider({
      collection: machines,
      source: createManualSource({
        capabilities: declare({ sort: declareSort(["cpu"], 1) }),
      }).source,
      navigation,
    });
    const release = provider.observe();
    expect(provider.store.query.state.get().slice.sort).toEqual(once);
    expect(navigation.read().getAll("sort")).toEqual(["cpu__asc"]);
    release();
  });
});
