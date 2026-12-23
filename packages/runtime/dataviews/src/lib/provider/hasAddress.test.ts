import { describe, expect, it } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import hasAddress from "./hasAddress.js";

const createProvider = (href?: string) =>
  createDataViewsProvider({
    collection: createCollection({
      identify: readId,
      fields: [{ field: "name", kind: "text" }],
    }),
    source: createManualSource().source,
    navigation: createRecordingNavigation(href === undefined ? {} : { href })
      .navigation,
  });

describe("hasAddress", () => {
  it("holds where the navigation adapter spells one", () => {
    expect(hasAddress(createProvider("/machines"))).toBe(true);
    expect(hasAddress(createProvider())).toBe(false);
  });
});
