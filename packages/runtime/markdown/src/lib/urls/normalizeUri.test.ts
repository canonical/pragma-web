import { describe, expect, it } from "vitest";
import normalizeUri from "./normalizeUri.js";

describe("normalizeUri", () => {
  it.each([
    ["https://example.com/a?b=c#d", "https://example.com/a?b=c#d"],
    ["a b", "a%20b"],
    ["<x>", "%3Cx%3E"],
    ["%20 and %zz %", "%20%20and%20%zz%20%25"],
    ["é", "%C3%A9"],
    ["😀", "%F0%9F%98%80"],
    ["a\uD800b", "a%EF%BF%BDb"],
    ["\uDC00", "%EF%BF%BD"],
  ])("encodes %j as %j", (value, expected) => {
    expect(normalizeUri(value)).toBe(expected);
  });
});
