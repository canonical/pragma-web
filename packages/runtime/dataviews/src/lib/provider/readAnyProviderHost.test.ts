import { describe, expect, expectTypeOf, it } from "vitest";
import { createManualSource, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import readAnyProviderHost from "./readAnyProviderHost.js";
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
const held: AnyDataViewsProvider = provider;

describe("readAnyProviderHost", () => {
  it("reads the host a held provider, or its store, was registered with", () => {
    expect(readAnyProviderHost(held)).toBe(readProviderHost(provider));
    expect(readAnyProviderHost(held.store)).toBe(readProviderHost(provider));
  });

  it("answers less what only the provider's own types can say of a record", () => {
    const host = readAnyProviderHost(held);
    expectTypeOf(host).not.toHaveProperty("complete");
    expectTypeOf(host.collection).not.toHaveProperty("identify");
    expect(host.readApplicability("name", {})).toBe("applies");
  });

  it("refuses a structural copy of a provider", () => {
    expect(() => readAnyProviderHost({ ...held })).toThrow(
      "a machine requires a provider created by createDataViewsProvider",
    );
  });
});
