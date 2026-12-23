// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import listRadioGroup from "./listRadioGroup.js";

/** The values of the group of the first radio in some markup. */
const listValues = (markup: string): readonly string[] => {
  const radio = attachMarkup(markup).querySelector("input");
  if (radio === null) throw new Error("expected a radio");
  return listRadioGroup(radio).map(({ value }) => value);
};

describe("listRadioGroup", () => {
  it("lists the enabled radios of one name in one form", () => {
    expect(
      listValues(`
        <input type="radio" name="a" value="1">
        <input type="radio" name="b" value="2">
        <input type="radio" name="a" value="3" disabled>
        <form><input type="radio" name="a" value="4"></form>
        <input type="radio" name="a" value="5">
      `),
    ).toEqual(["1", "5"]);
  });

  it("finds no group for a radio without a name, or off the page", () => {
    expect(listValues('<input type="radio"><input type="radio">')).toEqual([]);
    const loose = document.createElement("input");
    loose.type = "radio";
    loose.name = "a";
    expect(listRadioGroup(loose)).toEqual([]);
  });
});
