/**
 * Regression: a first-pass write that lands late is the loop's own echo.
 *
 * Before the fix, the loop awaited only where the location stood once its
 * first pass was done. A router applying the pass's write after the call
 * returned delivered that very spelling later, which the loop read as the
 * reader's move: what the snapshot's query was refused for stopped being
 * reported while the host still stood on the narrowed query.
 *
 * It also pins that a location already carrying what the host spells is
 * left unwritten, so the loop never awaits a write it never made.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

/** The spelling the first pass writes for the snapshot's executable query. */
const SNAPSHOT_SPELLING = "status=failed&page=1&size=50";

/**
 * A provider started from a refused snapshot over a location at `/machines`
 * whose writes wait in `pending` until landed — or, with `drops`, never land.
 */
const buildLagging = (drops = false) => {
  const memory = createMemoryNavigation();
  const pending: URLSearchParams[] = [];
  const navigation: NavigationAdapter = {
    ...memory,
    navigate(next) {
      if (!drops) {
        pending.push(next);
      }
    },
  };
  const provider = createDataViewsProvider({
    collection,
    source: createManualSource({
      capabilities: declare({ filter: { status: ["isAny"] } }),
      answer: answerWith([]),
    }).source,
    navigation,
    initialState: { query: "status=failed&owner__isSet=1" },
  });
  return {
    memory,
    pending,
    provider,
    /** The router applies the oldest navigation still waiting. */
    landNext: () => {
      const next = pending.shift();
      if (next !== undefined) {
        memory.navigate(next, { history: "replace", keepsQuery: false });
      }
    },
    readRefused: () =>
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
    readFilter: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ operands }) => operands),
  };
};

describe("regression 0053 — a late-landing write cleared kept refusals", () => {
  it("keeps reporting the snapshot's refusals when the write lands", () => {
    const { memory, pending, provider, landNext, readRefused, readFilter } =
      buildLagging();
    observeUntilFinished(provider);
    expect(readRefused()).toEqual(["owner__isSet"]);
    while (pending.length > 0) {
      landNext();
    }
    expect(readRefused()).toEqual(["owner__isSet"]);
    // And a later move of the reader's own is read as one.
    memory.navigate(new URLSearchParams("status=running"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(readRefused()).toEqual([]);
    expect(readFilter()).toEqual([["running"]]);
  });

  it("reads a return to where the location stood before the pass, once the write landed", () => {
    const { memory, provider, landNext, readFilter } = buildLagging();
    observeUntilFinished(provider);
    landNext();
    memory.navigate(new URLSearchParams(""), {
      history: "replace",
      keepsQuery: false,
    });
    expect(readFilter()).toEqual([]);
  });

  it("reads back a transition written while the first write has not landed", () => {
    const { pending, provider, landNext, readRefused, readFilter } =
      buildLagging();
    observeUntilFinished(provider);
    readProviderHost(provider).setPredicate({
      field: "status",
      operator: "isAny",
      operands: ["running"],
    });
    expect(readRefused()).toEqual([]);
    expect(readFilter()).toEqual([["running"]]);
    expect(pending.at(-1)?.get("status")).toBe("running");
    while (pending.length > 0) {
      landNext();
    }
    expect(readFilter()).toEqual([["running"]]);
    expect(readRefused()).toEqual([]);
  });

  it("adopts the first write when it lands after the reader moved elsewhere", () => {
    const { memory, pending, provider, landNext, readFilter } = buildLagging();
    observeUntilFinished(provider);
    expect(pending.at(0)?.toString()).toBe(SNAPSHOT_SPELLING);
    memory.navigate(new URLSearchParams("status=running"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(readFilter()).toEqual([["running"]]);
    landNext();
    expect(readFilter()).toEqual([["failed"]]);
  });

  it("adopts a spelling a dropped first write had, once observed again", () => {
    const { memory, provider, readFilter } = buildLagging(true);
    const release = provider.observe();
    release();
    memory.navigate(new URLSearchParams("status=running"), {
      history: "replace",
      keepsQuery: false,
    });
    observeUntilFinished(provider);
    expect(readFilter()).toEqual([["running"]]);
    memory.navigate(new URLSearchParams(SNAPSHOT_SPELLING), {
      history: "replace",
      keepsQuery: false,
    });
    expect(readFilter()).toEqual([["failed"]]);
  });

  it("writes nothing when the location already carries what a reset returns to", () => {
    const { navigation, writes } = createRecordingNavigation({
      params: "page=1&size=50",
    });
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({
        capabilities: declare({ filter: { status: ["isAny"] } }),
        answer: answerWith([]),
      }).source,
      navigation,
    });
    provider.store.reset();
    observeUntilFinished(provider);
    expect(writes).toEqual([]);
  });
});
