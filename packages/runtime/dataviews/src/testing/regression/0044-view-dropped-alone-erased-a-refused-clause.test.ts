/**
 * Regression: dropping an open view keeps the refused clauses beside it.
 *
 * Before the fix, the location loop spelled every move it wrote from the
 * host's query. Dropping a view the store did not have moves the view alone,
 * yet the loop respelled the whole location: a refused clause the location
 * carried vanished from it and from the report, and a snapshot's kept
 * refusals were cleared — a reload showed a broader query nobody asked for.
 */

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import {
  answerWith,
  createManualSource,
  createRecordingNavigation,
  declare,
  observeUntilFinished,
  openIndexedDBTab,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../../lib/collection/index.js";
import {
  createDataViewsProvider,
  readProviderHost,
} from "../../lib/provider/index.js";
import type { InitialState } from "../../lib/store/index.js";
import { createSavedViews } from "../../lib/views/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

/** A provider keeping views in an empty store, observed until they are listed. */
const observeWithViewsAt = async (
  params: string,
  initialState?: InitialState,
) => {
  const { navigation } = createRecordingNavigation({ params });
  const provider = createDataViewsProvider({
    collection,
    source: createManualSource({
      capabilities: declare({ filter: { status: ["isAny"] } }),
      answer: answerWith([]),
    }).source,
    navigation,
    views: createSavedViews(openIndexedDBTab(new IDBFactory())),
    initialState,
  });
  const views = provider.views;
  if (views === null) {
    throw new Error("expected views over the store given");
  }
  observeUntilFinished(provider);
  await waitForState(
    views.state.subscribe,
    () => views.state.get().listing.status === "ready",
    "the views listed",
  );
  return {
    navigation,
    provider,
    readRefused: () =>
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter),
  };
};

describe("regression 0044 — a view dropped alone erased a refused clause", () => {
  it("keeps a refused clause the location carries, and its report", async () => {
    const { navigation, provider, readRefused } = await observeWithViewsAt(
      "view=gone&status=melted",
    );
    expect(readProviderHost(provider).view.get()).toBeNull();
    expect(navigation.read().has("view")).toBe(false);
    expect(navigation.read().get("status")).toBe("melted");
    expect(readRefused()).toEqual(["status"]);
  });

  it("keeps reporting what the initial state's query was refused for", async () => {
    const { navigation, provider, readRefused } = await observeWithViewsAt("", {
      query: "view=gone&status=failed&owner__isSet=1",
    });
    expect(readProviderHost(provider).view.get()).toBeNull();
    expect(navigation.read().has("view")).toBe(false);
    expect(readRefused()).toEqual(["owner__isSet"]);
  });
});
