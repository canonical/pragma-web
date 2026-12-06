import { describe, expect, it } from "vitest";
import findDangerousScheme from "./findDangerousScheme.js";

describe("findDangerousScheme", () => {
  it.each([
    ["javascript:alert(1)", "javascript"],
    ["VBScript:x", "vbscript"],
    ["data:text/html,x", "data"],
    ["blob:https://example.com/id", "blob"],
    ["file:///etc/passwd", "file"],
    ["  \tjava\nscript:x", "javascript"],
  ])("finds the scheme of %j", (value, scheme) => {
    expect(findDangerousScheme(value)).toBe(scheme);
  });

  it.each([
    "mdi:home",
    "time: 3pm",
    "https://example.com",
    "javascript",
    "a javascript:x",
  ])("finds none in %j", (value) => {
    expect(findDangerousScheme(value)).toBeUndefined();
  });
});
