// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import createFieldEditor from "./createFieldEditor.js";
import typeText from "./typeInto.js";

/** The first element of some markup, and what it reports. */
const watch = (markup: string) => {
  const field = attachMarkup(markup).firstElementChild;
  if (!(field instanceof HTMLElement)) throw new Error("expected an element");
  const reports: string[] = [];
  for (const type of ["input", "change"]) {
    field.addEventListener(type, () => reports.push(type));
  }
  return { field, reports };
};

const flush = (work: () => unknown): void => {
  work();
};

/** Type into a field of a page that draws at once. */
const typeInto = (field: HTMLElement, text: string): void =>
  typeText(field, text, createFieldEditor(flush), flush);

describe("typeInto", () => {
  it("gives a field its new text, with the focus in it", () => {
    const { field, reports } = watch('<input value="old">');
    typeInto(field, "web");
    expect(field).toHaveProperty("value", "web");
    expect(document.activeElement).toBe(field);
    expect(reports).toEqual(["input"]);
  });

  it("chooses the option the text names, and fails where there is none", () => {
    const { field, reports } = watch(
      '<select><option value="is">name is<option value="has">name contains</select>',
    );
    typeInto(field, "name contains");
    expect(field).toHaveProperty("value", "has");
    expect(reports).toEqual(["input", "change"]);
    expect(() => typeInto(field, "has")).toThrow('no option "has" to choose');
  });

  it("fails where the page lets nothing be typed or chosen", () => {
    for (const markup of ["<input disabled>", "<input readonly>"]) {
      const { field, reports } = watch(markup);
      expect(() => typeInto(field, "web")).toThrow("takes no text now");
      expect(reports).toEqual([]);
    }
    const { field } = watch("<select><option disabled>web</select>");
    expect(() => typeInto(field, "web")).toThrow('no option "web"');
  });

  it("fails over what takes no text", () => {
    const { field } = watch("<button>Save</button>");
    expect(() => typeInto(field, "web")).toThrow(
      "no text to type into a button",
    );
  });
});
