import { describe, expect, it } from "vitest";
import { createManualSource, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import isDataViewsProvider from "./isDataViewsProvider.js";
import readProviderHost from "./readProviderHost.js";
import registerProviderHost from "./registerProviderHost.js";

const provider = createDataViewsProvider({
  collection: createCollection({ fields: [], identify: readId }),
  source: createManualSource().source,
});

describe("registerProviderHost", () => {
  it("pairs a provider and its store with its host, so the host reads back from either", () => {
    const host = readProviderHost(provider);
    const copy = { ...provider, store: { ...provider.store } };
    registerProviderHost(copy, host);
    expect(readProviderHost(copy)).toBe(host);
    expect(readProviderHost(copy.store)).toBe(host);
    expect(isDataViewsProvider(copy.store)).toBe(false);
  });
});
