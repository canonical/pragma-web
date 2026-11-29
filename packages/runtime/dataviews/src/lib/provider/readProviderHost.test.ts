import { describe, expect, it } from "vitest";
import { createManualSource, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import readProviderHost from "./readProviderHost.js";

const collection = createCollection({
  fields: [{ field: "name", kind: "text" }],
  identify: readId,
});
const provider = createDataViewsProvider({
  collection,
  source: createManualSource().source,
});

describe("readProviderHost", () => {
  it("reads the host a provider, or its store, was registered with", () => {
    expect(readProviderHost(provider).collection).toBe(collection);
    expect(readProviderHost(provider.store)).toBe(readProviderHost(provider));
  });

  it("refuses a structural copy of a provider", () => {
    expect(() => readProviderHost({ ...provider })).toThrow(
      "readProviderHost requires a provider created by createDataViewsProvider",
    );
  });
});
