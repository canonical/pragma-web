/**
 * Regression: a command issued while an observation's first pass runs is
 * written to the location.
 *
 * Before the fix, the loop marked every transition announced during its
 * first pass as heard. A command a listener issued then — woken by the
 * pass's adoption — was never written: the host stood on the command's query
 * while the location carried the one before it.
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
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import type { Predicate } from "../../lib/query/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
  ],
});

/** The predicate a listener's command moves the host to. */
const RUNNING: Predicate = {
  field: "status",
  operator: "isAny",
  operands: ["running"],
};

/**
 * A provider standing on `status=running`, over a recording location moved
 * to `moved` while nothing observed, so the first pass adopts; each state
 * publication runs the next of `steps`.
 */
const buildProvider = (moved: string, steps: (() => void)[]) => {
  const { navigation, writes } = createRecordingNavigation({
    params: "status=running",
  });
  const provider = createDataViewsProvider({
    collection,
    source: createManualSource({
      capabilities: declare({ filter: { status: ["isAny"] } }),
      answer: answerWith([]),
    }).source,
    navigation,
  });
  navigation.navigate(new URLSearchParams(moved), {
    history: "replace",
    keepsQuery: false,
  });
  writes.length = 0;
  readProviderHost(provider).state.subscribe(() => {
    steps.shift()?.();
  });
  return { navigation, writes, provider, host: readProviderHost(provider) };
};

describe("regression 0051 — a command during the first pass went unwritten", () => {
  it("writes a command a listener issues while the pass adopts", () => {
    const steps: (() => void)[] = [];
    const { navigation, provider, host } = buildProvider(
      "status=failed",
      steps,
    );
    steps.push(() => host.setPredicate(RUNNING));
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().slice.filter).toEqual([RUNNING]);
    expect(navigation.read().get("status")).toBe("running");
  });

  it("writes it once, entering history as a command does", () => {
    const steps: (() => void)[] = [];
    const { writes, provider, host } = buildProvider("status=failed", steps);
    steps.push(() => host.setPredicate(RUNNING));
    observeUntilFinished(provider);
    expect(
      writes.filter(([spelling]) => spelling.includes("status=running")),
    ).toEqual([["status=running&page=1&size=50", "push"]]);
  });

  it("writes the host as it stands, keeping a move made after the command", () => {
    const steps: (() => void)[] = [];
    const { navigation, writes, provider, host } = buildProvider(
      "status=failed",
      steps,
    );
    steps.push(
      () => host.setPredicate(RUNNING),
      () =>
        navigation.navigate(new URLSearchParams("status=failed&size=25"), {
          history: "replace",
          keepsQuery: false,
        }),
    );
    observeUntilFinished(provider);
    expect(
      provider.store.query.state
        .get()
        .slice.filter.map(({ operands }) => operands),
    ).toEqual([["failed"]]);
    expect(provider.store.query.state.get().window.size).toBe(25);
    expect(navigation.read().toString()).toBe("status=failed&page=1&size=25");
    expect(
      writes.some(([spelling]) => spelling.includes("status=running")),
    ).toBe(false);
  });

  it("pushes nothing when the location already carries the command's spelling", () => {
    const steps: (() => void)[] = [];
    const { navigation, writes, provider, host } = buildProvider(
      "status=failed",
      steps,
    );
    steps.push(
      () => host.setPredicate(RUNNING),
      () =>
        navigation.navigate(
          new URLSearchParams("status=running&page=1&size=50"),
          { history: "replace", keepsQuery: false },
        ),
    );
    observeUntilFinished(provider);
    expect(provider.store.query.state.get().slice.filter).toEqual([RUNNING]);
    expect(writes.filter(([, history]) => history === "push")).toEqual([]);
  });

  it("keeps a reset's cause, respelling a refused clause away", () => {
    const steps: (() => void)[] = [];
    const { navigation, provider } = buildProvider("status=melted", steps);
    steps.push(() => provider.store.reset());
    observeUntilFinished(provider);
    expect(navigation.read().has("status")).toBe(false);
    expect(provider.store.query.state.get().refused).toEqual([]);
  });
});
