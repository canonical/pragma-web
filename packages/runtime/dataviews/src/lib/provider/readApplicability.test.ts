import { describe, expect, it } from "vitest";
import { createManualSource, readId } from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import createDataViewsProvider from "./createDataViewsProvider.js";
import readApplicability from "./readApplicability.js";
import type { AnyDataViewsProvider } from "./types.js";

const provider = createDataViewsProvider({
  collection: createCollection({
    identify: readId,
    fields: [
      { field: "name", kind: "text" },
      { field: "kind", kind: "choices", options: ["vm", "metal"] },
      { field: "host", kind: "text", appliesTo: ["vm"] },
    ],
    discriminator: "kind",
  }),
  source: createManualSource().source,
});

describe("readApplicability", () => {
  it("answers by the types a field is scoped to", () => {
    const metal = { id: "m-1", kind: "metal" };
    expect(readApplicability(provider, "host", metal)).toBe("not-applicable");
    expect(readApplicability(provider, "name", metal)).toBe("applies");
    expect(readApplicability(provider, "host", { id: "v-1", kind: "vm" })).toBe(
      "applies",
    );
  });

  it("answers for a provider held over any collection", () => {
    const held: AnyDataViewsProvider = provider;
    const row: object = { id: "m-1", kind: "metal" };
    expect(readApplicability(held, "host", row)).toBe("not-applicable");
  });
});
