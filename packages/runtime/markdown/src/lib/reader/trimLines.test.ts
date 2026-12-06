import { describe, expect, it } from "vitest";
import trimLines from "./trimLines.js";

describe("trimLines", () => {
  it.each([
    ["  a  ", "  a  "],
    ["a  \n  b", "a\nb"],
    ["a\t\r\n\tb\r\tc", "a\r\nb\rc"],
    [" \n ", "\n"],
  ])("trims %j to %j", (value, expected) => {
    expect(trimLines(value)).toBe(expected);
  });
});
