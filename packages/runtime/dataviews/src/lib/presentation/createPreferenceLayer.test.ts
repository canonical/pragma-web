import { describe, expect, it } from "vitest";
import createPreferenceLayer from "./createPreferenceLayer.js";

describe("createPreferenceLayer", () => {
  it("changes keys at once, removing one set to undefined, and remembers which change wrote each", () => {
    const layer = createPreferenceLayer();
    layer.change({ "table.t.width": 100, "table.t.height": 20 }, 1);
    layer.change({ "table.t.height": undefined, "table.t.depth": 3 }, 2);
    expect(layer.values).toEqual({ "table.t.width": 100, "table.t.depth": 3 });
    expect(layer.readChangeToken("table.t.width")).toBe(1);
    expect(layer.readChangeToken("table.t.height")).toBe(2);
    expect(layer.readChangeToken("table.t.never")).toBeUndefined();
  });

  it("settles a read, keeping a change made since the read began and a removal too", () => {
    const layer = createPreferenceLayer();
    layer.change({ "table.t.width": 100 }, 1);
    layer.change({ "table.t.height": 20, "table.t.depth": undefined }, 2);
    // The read began after change 1 was sent and before change 2 was.
    layer.settle(
      {
        "table.t.width": 90,
        "table.t.height": 30,
        "table.t.depth": 4,
        "table.t.other": 5,
      },
      1,
      1,
    );
    expect(layer.values).toEqual({
      "table.t.width": 90,
      "table.t.height": 20,
      "table.t.other": 5,
    });
  });

  it("keeps a key whose write failed through a read, until it is written", () => {
    const layer = createPreferenceLayer();
    layer.change({ "table.t.width": 100 }, 1);
    layer.markFailed(["table.t.width"]);
    expect(layer.hasFailed()).toBe(true);
    expect(layer.listUnsaved()).toEqual({ "table.t.width": 100 });
    layer.settle({ "table.t.width": 90 }, 1, 1);
    expect(layer.values).toEqual({ "table.t.width": 100 });
    layer.markWritten(["table.t.width"]);
    expect(layer.hasFailed()).toBe(false);
    expect(layer.listUnsaved()).toEqual({});
    layer.settle({ "table.t.width": 90 }, 1, 1);
    expect(layer.values).toEqual({ "table.t.width": 90 });
  });

  it("reads a failed key that was removed meanwhile as removed", () => {
    const layer = createPreferenceLayer();
    layer.change({ "table.t.width": 100 }, 1);
    layer.markFailed(["table.t.width"]);
    layer.change({ "table.t.width": undefined }, 2);
    layer.settle({ "table.t.width": 90 }, 2, 2);
    expect(layer.values).toEqual({});
    // A key named for a prototype member has no value of its own either.
    const prototypeKey: Readonly<Record<string, undefined>> = {
      toString: undefined,
    };
    layer.change(prototypeKey, 3);
    layer.settle({ toString: "x" }, 2, 2);
    expect(layer.values).toEqual({});
  });

  it("clears the keys in its scopes, keeping a read begun before from bringing them back", () => {
    const layer = createPreferenceLayer();
    layer.change({ "table.t.width": 100, "table.u.order": ["a"] }, 1);
    expect(layer.settled).toBe(false);
    expect(layer.clear(["table.t"], 2)).toEqual(["table.t.width"]);
    layer.settle({ "table.t.hidden": ["b"], "table.u.order": ["a"] }, 2, 1);
    expect(layer.values).toEqual({ "table.u.order": ["a"] });
    expect(layer.settled).toBe(true);
    // A read begun after the clear landed knows it.
    layer.markCleared(2, false);
    layer.settle({ "table.t.hidden": ["b"] }, 2, 2);
    expect(layer.values).toEqual({ "table.t.hidden": ["b"] });
  });

  it("keeps a failed clear from every read, reported, until its retry lands", () => {
    const layer = createPreferenceLayer();
    layer.clear(["table.t"], 1);
    layer.clear(undefined, 2);
    layer.markCleared(1, true);
    expect(layer.hasFailed()).toBe(true);
    layer.settle({ "table.t.hidden": ["b"] }, 3, 3);
    expect(layer.values).toEqual({});
    expect(layer.retryClears(4)).toEqual([["table.t"]]);
    expect(layer.hasFailed()).toBe(true);
    expect(layer.retryClears(5)).toEqual([]);
    layer.markCleared(4, false);
    expect(layer.hasFailed()).toBe(false);
  });
});
