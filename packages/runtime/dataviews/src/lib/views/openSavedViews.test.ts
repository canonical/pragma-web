import { describe, expect, it } from "vitest";
import { createStandInViewStore, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import { createArraySource } from "../source/index.js";
import createSavedViews from "./createSavedViews.js";
import type { SavedViewsPort } from "./types.js";

const collection = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

describe("openSavedViews", () => {
  it("refuses a port createSavedViews did not make", () => {
    const port: SavedViewsPort = createSavedViews(createStandInViewStore());
    expect(() =>
      createDataViewsProvider({
        collection,
        source: createArraySource({ rows: [], collection }),
        views: { ...port },
      }),
    ).toThrow("the views port must come from createSavedViews");
  });
});
