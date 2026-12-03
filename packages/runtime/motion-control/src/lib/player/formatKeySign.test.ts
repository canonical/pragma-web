import { describe, expect, it } from "vitest";
import formatKeySign from "./formatKeySign.js";

describe("formatKeySign", () => {
  it("writes a key by the sign keyboards print on it", () => {
    expect(formatKeySign("Backspace")).toBe("⌫");
    expect(formatKeySign("enter")).toBe("⏎");
  });
  it("writes a key with no sign by its name", () => {
    expect(formatKeySign("K")).toBe("K");
  });
});
