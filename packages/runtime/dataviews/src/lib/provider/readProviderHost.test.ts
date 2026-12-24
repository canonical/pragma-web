import { describe, expect, expectTypeOf, it } from "vitest";
import { createManualSource, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import readProviderHost from "./readProviderHost.js";
import type { AnyDataViewsProvider } from "./types.js";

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

  it("answers in the provider's own types, so takes none held over any collection", () => {
    const held: AnyDataViewsProvider = provider;
    expectTypeOf(readProviderHost(provider)).toHaveProperty("complete");
    // @ts-expect-error a held provider cannot say what its host completes with
    expect(readProviderHost(held)).toBe(readProviderHost(provider));
  });

  it("refuses a structural copy of a provider", () => {
    expect(() => readProviderHost({ ...provider })).toThrow(
      "readProviderHost requires a provider created by createDataViewsProvider",
    );
  });
});
