// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import isTabStop from "./isTabStop.js";

/** Whether Tab stops at each input of some markup. */
const readStops = (markup: string): readonly boolean[] =>
  Array.from(attachMarkup(markup).querySelectorAll("input"), isTabStop);

describe("isTabStop", () => {
  it("holds for what can take the focus and is on the page", () => {
    expect(
      readStops(
        '<input><input disabled><input tabindex="-1"><p hidden><input></p>',
      ),
    ).toEqual([true, false, false, false]);
  });

  it("holds for one radio of a group: the ticked one, else the first", () => {
    const radio = '<input type="radio" name="a">';
    expect(readStops(radio + radio)).toEqual([true, false]);
    expect(readStops(`${radio}<input type="radio" name="a" checked>`)).toEqual([
      false,
      true,
    ]);
    expect(readStops('<input type="radio"><input type="radio">')).toEqual([
      true,
      true,
    ]);
  });
});
