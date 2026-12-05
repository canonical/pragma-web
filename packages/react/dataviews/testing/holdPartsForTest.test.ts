import { describe, expect, it } from "vitest";
import { deferPart } from "../src/lib/utils/index.js";
import holdPartsForTest from "./holdPartsForTest.js";

const Part = deferPart(async () => () => "loaded", { name: "Loaded" });

describe("holdPartsForTest", () => {
  it("holds the parts until the test ends", async () => {
    holdPartsForTest();
    const load = Part.load();
    expect(Part.isLoaded()).toBe(false);
    void load;
  });

  it("lets them through once the test that held them ended", async () => {
    await Part.load();
    expect(Part.isLoaded()).toBe(true);
  });
});
