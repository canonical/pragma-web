import { describe, expect, it } from "vitest";
import isPlainClick from "./isPlainClick.js";

const click = {
  button: 0,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
};

describe("isPlainClick", () => {
  it("takes the main button alone", () => {
    expect(isPlainClick(click)).toBe(true);
    expect(isPlainClick({ ...click, button: 1 })).toBe(false);
  });

  it.each(["altKey", "ctrlKey", "metaKey", "shiftKey"])(
    "leaves a click with %s held to the browser",
    (key) => {
      expect(isPlainClick({ ...click, [key]: true })).toBe(false);
    },
  );
});
