import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import type { KeyPress } from "../keyboard/index.js";
import createControlKeys from "./createControlKeys.js";

describe("createControlKeys", () => {
  /** The keys of a bar, with the entry's own keys recorded. */
  const createKeys = (params: string) => {
    const parts = createQueryBarParts(params);
    const inEdit: string[] = [];
    const press = createControlKeys({
      ...parts,
      pressInEdit: ({ key }) => inEdit.push(key) > 0,
    });
    return {
      ...parts,
      inEdit,
      press: (id: string, key: string, more: Partial<KeyPress> = {}) =>
        press(id, {
          key,
          shift: false,
          modified: false,
          composing: false,
          caret: null,
          ...more,
        }),
    };
  };

  it("searches with Enter in the bar's entry", () => {
    const { press, editing, scope } = createKeys("");
    editing.dispatch({ type: "typeText", text: "al" });
    expect(press("entry", "Enter")).toBe(true);
    expect(scope.group.state.get().slice.search).toBe("al");
    expect(editing.read().text).toBe("");
  });

  it("removes a chip, or types from it in the entry", () => {
    const { press, editing, listFilter } = createKeys(
      "name__contains=a&status=failed",
    );
    expect(press("name__contains__0:field", "n")).toBe(true);
    expect(editing.read()).toMatchObject({ text: "n", activeItem: "entry" });
    expect(press("name__contains__0:remove", "Delete")).toBe(true);
    expect(listFilter()).toEqual(["status isAny failed"]);
  });

  it("hands an open entry its own keys, and takes none composing", () => {
    const { press, clause, inEdit, readDraft } = createKeys("name__contains=a");
    clause.openPart(readDraft(), "value");
    const entry = "name__contains__0:entry";
    expect(press(entry, "Tab", { composing: true })).toBe(false);
    expect(press(entry, "Tab")).toBe(true);
    expect(inEdit).toEqual(["Tab"]);
    expect(press("nowhere", "Tab")).toBe(false);
  });
});
