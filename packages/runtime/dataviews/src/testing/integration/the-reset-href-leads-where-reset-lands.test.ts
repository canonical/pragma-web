/**
 * A reset's href is the adapter's href of the query the reset lands on:
 * `to`, or the initial state, with the view it names. It carries no
 * refused clause, since a reset clears them, and leaves out a table's
 * arrangement where the reset clears that table's preferences. Null
 * without an href, where the reset leaves the query alone, and where the
 * source refuses `to`.
 */

import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  createStandInViewStore,
  declare,
  declareSort,
  observeUntilFinished,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createMemoryNavigation,
  createRequestNavigation,
  type NavigationAdapter,
} from "../../lib/navigation/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import type { InitialState } from "../../lib/store/index.js";
import { createSavedViews } from "../../lib/views/index.js";

const machines = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "cores", kind: "number" },
  ],
});

const capabilities = declare({
  filter: { status: ["isAny"] },
  sort: declareSort(["cores"]),
});

/** A provider keeping views, over an adapter, from an initial state. */
const build = (
  navigation: NavigationAdapter,
  initialState: InitialState = {},
) =>
  createDataViewsProvider({
    collection: machines,
    source: createManualSource({ capabilities, answer: answerWith([]) }).source,
    navigation,
    initialState,
    views: createSavedViews(createStandInViewStore()),
  });

/** The request a server render stands on, an arrangement among its parameters. */
const REQUEST =
  "https://example.test/machines?status=failed&tab=x&table.t.hidden=cores";

describe("the reset href", () => {
  it.fails("leads to the initial state with the view it names, the arrangement left out", () => {
    const { store } = build(createRequestNavigation({ url: REQUEST }), {
      query: "view=a&sort=cores__desc",
    });
    expect(readProviderHost(store).spellResetHref()).toBe(
      "/machines?view=a&tab=x&sort=cores__desc&page=1&size=50",
    );
    expect(
      readProviderHost(store).spellResetHref({
        at: ["query", "preferences.table.t"],
      }),
    ).toBe("/machines?view=a&tab=x&sort=cores__desc&page=1&size=50");
  });

  it.fails("keeps the arrangement where only the query is reset, until observed", () => {
    const recording = createRecordingNavigation({
      href: "/machines?status=failed&table.t.hidden=cores",
    });
    const provider = build(recording.navigation);
    expect(readProviderHost(provider).spellResetHref({ at: "query" })).toBe(
      "/machines?table.t.hidden=cores&page=1&size=50",
    );
    observeUntilFinished(provider);
    expect(readProviderHost(provider).spellResetHref({ at: "query" })).toBe(
      "/machines?page=1&size=50",
    );
  });

  it.fails("leaves out only the arrangement in the reset's scope, until observed", () => {
    const { store } = build(
      createRequestNavigation({
        url: "https://example.test/machines?status=failed&table.t.hidden=cores&table.u.hidden=status",
      }),
    );
    expect(
      readProviderHost(store).spellResetHref({
        at: ["query", "preferences.table.t"],
      }),
    ).toBe("/machines?table.u.hidden=status&page=1&size=50");
  });

  it.fails("leads to `to` over the initial state", () => {
    const { store } = build(createRequestNavigation({ url: REQUEST }), {
      query: "sort=cores__desc",
    });
    expect(
      readProviderHost(store).spellResetHref({
        to: { query: "status=running" },
      }),
    ).toBe("/machines?tab=x&status=running&page=1&size=50");
    expect(
      readProviderHost(store).spellResetHref({ at: "query", to: {} }),
    ).toBe("/machines?tab=x&table.t.hidden=cores&page=1&size=50");
  });

  it.fails("carries no refused clause", () => {
    const { store } = build(
      createRequestNavigation({
        url: "https://example.test/machines?status=bogus&sort=cores__desc",
      }),
    );
    expect(store.query.state.get().refused).not.toEqual([]);
    expect(readProviderHost(store).spellResetHref()).toBe(
      "/machines?page=1&size=50",
    );
  });

  it.fails("is null without an href, a query reset, or a `to` the source accepts", () => {
    expect(
      readProviderHost(build(createMemoryNavigation())).spellResetHref(),
    ).toBeNull();
    const { store } = build(createRequestNavigation({ url: REQUEST }));
    expect(
      readProviderHost(store).spellResetHref({ at: "preferences.table.t" }),
    ).toBeNull();
    expect(
      readProviderHost(store).spellResetHref({ at: "preferences" }),
    ).toBeNull();
    expect(
      readProviderHost(store).spellResetHref({ to: { query: "status=bogus" } }),
    ).toBeNull();
  });
});
