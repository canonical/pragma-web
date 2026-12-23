import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import createEntryKeys from "./createEntryKeys.js";

describe("createEntryKeys", () => {
  /** The value of the first clause open, with the entry's keys over it. */
  const openValue = (params: string) => {
    const parts = createQueryBarParts(params);
    const { scope, editing, list, clause, readDraft } = parts;
    const press = createEntryKeys(scope, editing, list, clause);
    clause.openPart(readDraft(), "value");
    return {
      ...parts,
      press: (key: string, shift = false) =>
        press({ key, shift, modified: false, composing: false, caret: null }),
    };
  };

  it("applies what is typed with Enter, and drops it with Escape", () => {
    const { press, clause, readDraft, listFilter } =
      openValue("name__contains=a");
    clause.typePart("b");
    expect(press("Enter")).toBe(true);
    expect(listFilter()).toEqual(["name contains b"]);
    clause.openPart(readDraft(), "value");
    clause.typePart("c");
    expect(press("Escape")).toBe(true);
    expect(listFilter()).toEqual(["name contains b"]);
  });

  it("walks back a part with Shift+Tab, and out past the last", () => {
    const { press, editing } = openValue("name__contains=a");
    expect(press("Tab", true)).toBe(true);
    expect(editing.readOpen()?.part).toBe("operator");
    press("Tab");
    press("Tab");
    expect(editing.readWish()).toEqual({
      kind: "beyond",
      direction: "forward",
    });
  });

  it("leaves any other key to the text", () => {
    const { press } = openValue("name__contains=a");
    expect(press(" ")).toBe(false);
    expect(press("x")).toBe(false);
  });
});
