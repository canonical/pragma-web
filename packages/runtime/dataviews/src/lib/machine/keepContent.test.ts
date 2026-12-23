import { describe, expect, it } from "vitest";
import keepContent from "./keepContent.js";

describe("keepContent", () => {
  it("returns the previous value where all of it is the same", () => {
    const previous = { a: [1, { b: "x" }], c: null };
    expect(keepContent(previous, { a: [1, { b: "x" }], c: null })).toBe(
      previous,
    );
  });

  it("keeps the members and the items that did not change", () => {
    const previous = { kept: { a: 1 }, items: [{ a: 1 }, { a: 2 }] };
    const next = keepContent(previous, {
      kept: { a: 1 },
      items: [{ a: 1 }, { a: 3 }],
    });
    expect(next).toEqual({ kept: { a: 1 }, items: [{ a: 1 }, { a: 3 }] });
    expect(next.kept).toBe(previous.kept);
    expect(next.items[0]).toBe(previous.items[0]);
  });

  it("finds an item by its id, wherever it moved", () => {
    const previous = [
      { id: "a", n: 1 },
      { id: "b", n: 2 },
    ];
    const next = keepContent(previous, [{ id: "b", n: 2 }]);
    expect(next).toEqual([{ id: "b", n: 2 }]);
    expect(next[0]).toBe(previous[1]);
  });

  it("tells a missing member from an undefined one", () => {
    const previous: Readonly<Record<string, unknown>> = { a: undefined };
    expect(Object.keys(keepContent(previous, { b: undefined }))).toEqual(["b"]);
  });

  it("compares anything else by identity", () => {
    const previous = { at: new Date(0) };
    const next = { at: new Date(0) };
    expect(keepContent(previous, next).at).toBe(next.at);
    expect(keepContent([], {})).toEqual({});
    expect(keepContent(Number.NaN, Number.NaN)).toBeNaN();
  });
});
