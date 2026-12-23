/**
 * Regression: what a snapshot's query was refused for stays reported once
 * the provider is observed.
 *
 * Before the fix, a location carrying no query took the host's spelling on
 * the first observation and read it back. The spelling had the refused
 * clause left out already, so the read found nothing refused and cleared
 * the report: the server and the hydrating client drew the notice, and it
 * vanished once the page mounted.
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
import { createDataViewsProvider } from "../../lib/provider/index.js";

const collection = createCollection({
  identify: readId,
  fields: [
    { field: "status", kind: "choices", options: ["failed", "running"] },
    { field: "owner", kind: "presence" },
  ],
});

const capabilities = declare({ filter: { status: ["isAny"] } });

describe("regression 0039 — a snapshot's refusals went unreported once observed", () => {
  it("keeps reporting them until the location carries a query of its own", () => {
    const { navigation } = createRecordingNavigation();
    const provider = createDataViewsProvider({
      collection,
      source: createManualSource({ capabilities, answer: answerWith([]) })
        .source,
      navigation,
      initialState: { query: "status=failed&owner__isSet=1" },
    });
    const readRefused = () =>
      provider.store.query.state
        .get()
        .refused.map(({ parameter }) => parameter);
    expect(readRefused()).toEqual(["owner__isSet"]);
    observeUntilFinished(provider);
    expect(navigation.read().has("owner__isSet")).toBe(false);
    expect(readRefused()).toEqual(["owner__isSet"]);
    navigation.navigate(new URLSearchParams("status=failed"), {
      history: "replace",
      keepsQuery: false,
    });
    expect(readRefused()).toEqual([]);
  });
});
