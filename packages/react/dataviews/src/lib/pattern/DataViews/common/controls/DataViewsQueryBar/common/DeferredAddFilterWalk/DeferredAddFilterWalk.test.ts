import { describe, expect, it } from "vitest";
import { holdPartsForTest } from "../../../../../../../../../testing/index.js";
import DeferredAddFilterWalk from "./DeferredAddFilterWalk.js";

describe("DeferredAddFilterWalk", () => {
  it("loads the walk's chunk once released", async () => {
    const hold = holdPartsForTest();
    const load = DeferredAddFilterWalk.load();
    expect(DeferredAddFilterWalk.isLoaded()).toBe(false);
    await hold.release();
    await load;
    expect(DeferredAddFilterWalk.isLoaded()).toBe(true);
  });
});
