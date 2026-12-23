import { describe, expect, it } from "vitest";
import {
  buildPage,
  createManualSource,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { declareCapabilities } from "../source/index.js";
import readAnswerCount from "./readAnswerCount.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

/** A provider over a source that answers when told to. */
const createMachineProvider = () => {
  const source = createManualSource<{ readonly id: string }>({
    capabilities: declareCapabilities(machines, {
      counts: { pageable: "exact", matched: "exact" },
    }),
  });
  const provider = createDataViewsProvider({
    collection: machines,
    source: source.source,
  });
  return { provider, source };
};

/** A provider settled on a page of two machines. */
const settle = () => {
  const { provider, source } = createMachineProvider();
  const stop = provider.observe();
  source.readLatest().deliver({
    status: "succeeded",
    page: buildPage([{ id: "m1" }, { id: "m2" }]),
  });
  return { provider, stop };
};

describe("readAnswerCount", () => {
  it("reads null while a request is pending", () => {
    const { provider } = createMachineProvider();
    provider.observe();
    expect(readAnswerCount(provider.store.result.state.get())).toBeNull();
  });

  it("reads the matched count once the result answers the query", () => {
    const { provider } = settle();
    expect(readAnswerCount(provider.store.result.state.get())).toEqual({
      kind: "exact",
      value: 2,
    });
  });

  it("reads unknown where the result answers another query, failed or counts nothing", () => {
    const { provider } = settle();
    const settled = provider.store.result.state.get();
    expect(readAnswerCount({ ...settled, resultMatchesQuery: false })).toEqual({
      kind: "unknown",
    });
    expect(
      readAnswerCount({
        ...settled,
        outcome: { ...settled.outcome, status: "failed" } as never,
      }),
    ).toEqual({ kind: "unknown" });
    expect(
      readAnswerCount({
        ...settled,
        outcome: { ...settled.outcome, counts: null },
      }),
    ).toEqual({ kind: "unknown" });
  });
});
