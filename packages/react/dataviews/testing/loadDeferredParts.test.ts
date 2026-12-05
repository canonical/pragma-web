import { describe, expect, it } from "vitest";
import { deferPart } from "../src/lib/utils/index.js";
import loadDeferredParts from "./loadDeferredParts.js";

describe("loadDeferredParts", () => {
  it("loads every part defined so far", async () => {
    const Part = deferPart(async () => () => "loaded", { name: "Loaded" });
    expect(Part.isLoaded()).toBe(false);
    await loadDeferredParts();
    expect(Part.isLoaded()).toBe(true);
  });
});
