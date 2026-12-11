import { describe, expect, it } from "vitest";
import isSanitizedUrl from "./isSanitizedUrl.js";

describe("isSanitizedUrl", () => {
  it.each([
    ["href", "https://example.com", true],
    ["href", "HTTPS://example.com", false],
    ["href", "javascript:alert(1)", false],
    ["src", "./a:b", true],
    ["src", "a?b:c", true],
    ["cite", "#x:y", true],
    ["href", "relative", true],
    ["title", "javascript:alert(1)", true],
  ])("tells %s=%j is kept: %s", (name, value, expected) => {
    expect(isSanitizedUrl(name, value)).toBe(expected);
  });
});
