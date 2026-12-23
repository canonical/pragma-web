import { describe, expect, it } from "vitest";
import {
  createManualSource,
  createRecordingNavigation,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import hasDestinations from "./hasDestinations.js";

const machines = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

const createProvider = (href?: string) =>
  createDataViewsProvider({
    collection: machines,
    source: createManualSource<{ readonly id: string }>().source,
    navigation: createRecordingNavigation(href === undefined ? {} : { href })
      .navigation,
  });

describe("hasDestinations", () => {
  it("says whether the adapter spells an address", () => {
    expect(hasDestinations(createProvider("/machines"))).toBe(true);
    expect(hasDestinations(createProvider())).toBe(false);
  });
});
