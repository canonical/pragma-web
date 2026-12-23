import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import createEditSession from "./createEditSession.js";

describe("createEditSession", () => {
  const { readDraft } = createQueryBarParts("name__contains=a");
  const draft = readDraft();
  const item = "name__contains__0";
  /** A session with the value open, its focus settled. */
  const openValue = () => {
    const editing = createEditSession();
    editing.dispatch({ type: "edit", draft, part: "value", typed: "a" });
    return editing;
  };

  it("asks for focus on the entry it opens, open already or not", () => {
    const editing = openValue();
    expect(editing.readWish()).toMatchObject({ kind: "item" });
    editing.settleFocus();
    editing.dispatch({ type: "edit", draft, part: "value", typed: "b" });
    expect(editing.readWish()).toMatchObject({ kind: "item" });
    expect(editing.readOpen()).toMatchObject({ part: "value", typed: "b" });
  });

  it("closes the list with its entry, asking for the part it left", () => {
    const editing = openValue();
    editing.moveList({ at: "edit", highlighted: "x" });
    editing.dispatch({ type: "close", item, focus: "value" });
    expect(editing.readOpen()).toBeNull();
    expect(editing.readList().at).toBeNull();
    expect(editing.readWish()).toEqual({
      kind: "part",
      item,
      part: "value",
      operator: null,
    });
    // A range's bound is told apart by its operator.
    editing.dispatch({ type: "close", item, focus: "value", operator: "lte" });
    expect(editing.readWish()).toMatchObject({ operator: "lte" });
  });

  it("asks for the control the stop moves to", () => {
    const editing = createEditSession();
    editing.dispatch({ type: "moveStop", item });
    expect(editing.readWish()).toEqual({ kind: "item", item });
    editing.wish(null);
    expect(editing.readWish()).toBeNull();
  });
});
