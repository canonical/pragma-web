// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import createFieldEditor from "./createFieldEditor.js";

/** A focused field, what types into it, and what it reports. */
const watchField = () => {
  const field = attachMarkup("<input>").querySelector("input");
  if (field === null) throw new Error("expected a field");
  const reports: string[] = [];
  for (const type of ["input", "change", "blur"]) {
    field.addEventListener(type, () => reports.push(`${type} ${field.value}`));
  }
  field.focus();
  const editor = createFieldEditor((work) => {
    work();
  });
  return { field, reports, editor };
};

describe("createFieldEditor", () => {
  it("reports each edit as input, and all of them as one change on leaving", () => {
    const { field, reports, editor } = watchField();
    editor.edit(field, "a");
    editor.edit(field, "ab");
    expect(reports).toEqual(["input a", "input ab"]);
    field.blur();
    expect(reports.slice(2)).toEqual(["change ab", "blur ab"]);
  });

  it("reports no change where the text is back to what it was", () => {
    const { field, reports, editor } = watchField();
    editor.edit(field, "a");
    editor.edit(field, "");
    field.blur();
    expect(reports).toEqual(["input a", "input ", "blur "]);
  });

  it("reports a change once, and only after an edit", () => {
    const { field, reports, editor } = watchField();
    editor.commit(field);
    editor.edit(field, "a");
    editor.commit(field);
    editor.commit(field);
    field.blur();
    expect(reports).toEqual(["input a", "change a", "blur a"]);
  });
});
