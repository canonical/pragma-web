import { describe, expect, it, vi } from "vitest";
import {
  createStandInViewStore,
  observeUntilFinished,
  readId,
  waitForState,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { createArraySource } from "../source/index.js";
import createSavedViews from "./createSavedViews.js";

const collection = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

describe("createSavedViews", () => {
  it("opens the provider's session over the store it was built over", async () => {
    const list = vi.fn(async () => ({ views: [], unreadable: [] }));
    const provider = createDataViewsProvider({
      collection,
      source: createArraySource({ rows: [], collection }),
      views: createSavedViews(createStandInViewStore({ list })),
    });
    const { views } = provider;
    if (views === null) {
      throw new Error("the provider was given views");
    }
    expect(list).not.toHaveBeenCalled();
    observeUntilFinished(provider);
    await waitForState(
      views.state.subscribe,
      () => views.state.get().listing.status === "ready",
      "the views listed",
    );
    expect(list).toHaveBeenCalledTimes(1);
  });
});
