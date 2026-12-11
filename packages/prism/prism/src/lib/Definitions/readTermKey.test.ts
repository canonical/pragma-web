import { describe, expect, it } from "vitest";
import { ontologies } from "../../testing/graph/index.js";
import readTermKey from "./readTermKey.js";
import type { Ontologies } from "./types.js";

describe("readTermKey", () => {
  it("names each class by its compact name, by its IRI", () => {
    const keys = readTermKey(ontologies as unknown as Ontologies);

    expect(keys.get("https://ds.canonical.com/Component")).toBe("ds:Component");
    expect(keys.get("https://ds.canonical.com/tier")).toBeUndefined();
  });
});
