import { describe, expect, it } from "vitest";
import readKeyPress from "./readKeyPress.js";

const EVENT = {
  key: "a",
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  isComposing: false,
  keyCode: 65,
};

/** A field holding "web", with this much of it selected. */
const select = (
  selectionStart: number | null,
  selectionEnd = selectionStart,
) => ({
  value: "web",
  selectionStart,
  selectionEnd,
});

describe("readKeyPress", () => {
  it("reads a plain key on a control without text", () => {
    expect(readKeyPress(EVENT, null)).toEqual({
      key: "a",
      shift: false,
      modified: false,
      composing: false,
      caret: null,
    });
  });

  it.each(["ctrlKey", "metaKey", "altKey"])(
    "takes %s for a command",
    (held) => {
      expect(readKeyPress({ ...EVENT, [held]: true }, null)).toMatchObject({
        modified: true,
        shift: false,
      });
    },
  );

  it("tells Shift and an input method apart from a command", () => {
    expect(
      readKeyPress({ ...EVENT, shiftKey: true, isComposing: true }, null),
    ).toMatchObject({ shift: true, composing: true, modified: false });
  });

  it("takes the key that ends a composition in Safari for the input method's", () => {
    const ending = { ...EVENT, key: "Enter", keyCode: 229 };
    expect(readKeyPress(ending, null)).toHaveProperty("composing", true);
    const plain = { ...EVENT, key: "Enter", keyCode: 13 };
    expect(readKeyPress(plain, null)).toHaveProperty("composing", false);
  });

  it.each([
    ["at the start", select(0), "start"],
    ["at the end", select(3), "end"],
    ["between two letters", select(1), "inside"],
    ["over a selection up to the end", select(1, 3), "end"],
    ["over a selection from the start", select(0, 2), "start"],
    ["over the whole text", select(0, 3), "both"],
    ["in an empty text", { ...select(0), value: "" }, "both"],
    ["in a field that has no selection", select(null), "inside"],
  ])("reads the caret %s", (_, field, caret) => {
    expect(readKeyPress(EVENT, field)).toHaveProperty("caret", caret);
  });
});
