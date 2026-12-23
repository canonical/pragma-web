import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import type { QueryBarChoice } from "../clauses/index.js";

describe("createSuggestionList", () => {
  /** The list under the open value of a status. */
  const openStatus = () => {
    const parts = createQueryBarParts("status=failed");
    parts.clause.openPart(parts.readDraft(), "value");
    parts.editing.moveList({ at: "edit" });
    const chosen: QueryBarChoice[] = [];
    const press = (key: string, modified = false) =>
      parts.list.press(
        "edit",
        { key, modified, shift: false, composing: false, caret: null },
        (choice) => void chosen.push(choice),
      );
    return { ...parts, chosen, press };
  };

  it("is closed until an entry has focus", () => {
    const { list, editing } = createQueryBarParts();
    expect(list.read()).toEqual({ status: "closed" });
    editing.moveList({ at: "entry" });
    expect(list.read()).toMatchObject({ status: "open", footer: null });
    expect(list.isListedValue()).toBe(false);
  });

  it("chooses the highlighted option", () => {
    const { list, chosen, press } = openStatus();
    expect(list.isListedValue()).toBe(true);
    expect(press("Enter")).toBe(false);
    expect(press("ArrowDown")).toBe(true);
    const { choice } = list.findHighlighted() ?? {};
    expect(press("Enter")).toBe(true);
    expect(chosen).toEqual([choice]);
    expect(list.findHighlighted()).toBeUndefined();
  });

  it("highlights nothing once the highlighted option goes", () => {
    const { list, editing, press } = openStatus();
    press("ArrowDown");
    expect(list.read()).toMatchObject({ highlighted: expect.any(String) });
    editing.dispatch({ type: "typePart", text: "nowhere" });
    expect(list.read()).not.toHaveProperty("highlighted");
    editing.dispatch({ type: "typePart", text: "failed" });
    expect(list.read()).toMatchObject({ status: "open", highlighted: null });
  });

  it("closes with Escape, and opens again with Down", () => {
    const { list, press } = openStatus();
    expect(press("Escape")).toBe(true);
    expect(list.read()).toEqual({ status: "closed" });
    expect(press("Escape")).toBe(false);
    expect(press("ArrowDown", true)).toBe(true);
    expect(list.read()).toMatchObject({ status: "open", highlighted: null });
  });
});
