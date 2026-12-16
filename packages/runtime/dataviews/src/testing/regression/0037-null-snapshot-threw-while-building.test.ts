/**
 * Regression: a snapshot that is not an object is read as none.
 *
 * Before the fix, a snapshot's query and arrangement were checked, but the
 * snapshot itself was trusted. A page embedding `null` where the snapshot
 * was expected — parsed by `JSON.parse` into a value typed as a snapshot —
 * threw while the provider was built, reading the arrangement of nothing.
 *
 * The snapshot a provider starts from is now its `initialState`, which
 * carries the query alone; the case holds for it as it did.
 */

import { describe, expect, it } from "vitest";
import { createManualSource, declare, readId } from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import { createDataViewsProvider } from "../../lib/provider/index.js";
import { EMPTY_SLICE } from "../../lib/query/index.js";
import type { InitialState } from "../../lib/store/index.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "status", kind: "choices", options: ["failed"] }],
});

describe("regression 0037 — a null snapshot threw while building", () => {
  it.each(["null", "[]", '"status=failed"'])(
    "builds on %s as on no snapshot",
    (text) => {
      const initialState: InitialState = JSON.parse(text);
      const provider = createDataViewsProvider({
        collection: machines,
        source: createManualSource({ capabilities: declare({}) }).source,
        initialState,
      });
      expect(provider.store.query.state.get().slice).toEqual(EMPTY_SLICE);
      expect(provider.store.preferences.state.get().presentation).toEqual({});
      expect(provider.store.query.state.get().refused).toEqual([]);
    },
  );
});
