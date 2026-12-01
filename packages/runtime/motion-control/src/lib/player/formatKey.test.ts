import { describe, expect, it } from "vitest";
import formatKey from "./formatKey.js";

describe("formatKey", () => {
  it("puts the sign keyboards print on a key before its name", () => {
    expect(formatKey("Enter")).toBe("⏎ Enter");
    expect(formatKey("Backspace")).toBe("⌫ Backspace");
    expect(formatKey("Escape")).toBe("⎋ Escape");
    expect(formatKey("esc")).toBe("⎋ esc");
    expect(formatKey("Tab")).toBe("⇥ Tab");
  });
  it("leaves a key with no sign as its name", () => {
    expect(formatKey("K")).toBe("K");
    expect(formatKey("/")).toBe("/");
    expect(formatKey("")).toBe("");
  });
});
