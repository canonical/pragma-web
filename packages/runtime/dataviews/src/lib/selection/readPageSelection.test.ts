import { describe, expect, it } from "vitest";
import createSelection from "./createSelection.js";
import readPageSelection from "./readPageSelection.js";

describe("readPageSelection", () => {
  it("is mixed when some of the page is selected, checked when all is", () => {
    const selection = createSelection();
    const read = () => {
      const { checked, mixed } = readPageSelection(selection, ["a", "b"]);
      return { checked, mixed };
    };
    expect(read()).toEqual({ checked: false, mixed: false });
    selection.add(["a"]);
    expect(read()).toEqual({ checked: false, mixed: true });
    selection.add(["b"]);
    expect(read()).toEqual({ checked: true, mixed: false });
  });

  it("is never checked over an empty page", () => {
    const selection = createSelection();
    selection.add(["a"]);
    expect(readPageSelection(selection, [])).toMatchObject({
      checked: false,
      mixed: false,
    });
  });

  it("toggles the page alone, keeping what is selected elsewhere", () => {
    const selection = createSelection();
    const toggle = () => readPageSelection(selection, ["a", "b"]).toggle();
    selection.add(["a", "elsewhere"]);
    toggle();
    expect([...selection.state.get().ids].sort()).toEqual([
      "a",
      "b",
      "elsewhere",
    ]);
    toggle();
    expect([...selection.state.get().ids]).toEqual(["elsewhere"]);
  });
});
