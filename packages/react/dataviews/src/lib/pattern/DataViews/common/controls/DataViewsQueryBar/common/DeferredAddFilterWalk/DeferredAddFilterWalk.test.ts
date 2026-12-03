import { describe, expect, it, onTestFinished } from "vitest";
import { holdDeferredParts } from "../../../../../../../../../testing/index.js";
import DeferredAddFilterWalk from "./DeferredAddFilterWalk.js";

describe("DeferredAddFilterWalk", () => {
  it("loads the walk's chunk once released", async () => {
    const hold = holdDeferredParts();
    onTestFinished(() => hold.release());
    const load = DeferredAddFilterWalk.load();
    expect(DeferredAddFilterWalk.isLoaded()).toBe(false);
    await hold.release();
    await load;
    expect(DeferredAddFilterWalk.isLoaded()).toBe(true);
  });
});
