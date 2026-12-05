import { describe, expect, it } from "vitest";
import readOrigin from "./readOrigin.js";

describe("readOrigin", () => {
  it("defaults to localhost on the port", () => {
    expect(readOrigin(undefined, 5174)).toBe("http://localhost:5174");
  });

  it("keeps only the origin of ORIGIN", () => {
    expect(readOrigin("https://example.com/base/", 5174)).toBe(
      "https://example.com",
    );
  });

  it.each(["/", "example.com", "ftp://example.com", ""])(
    "fails with a clear message for %j",
    (configured) => {
      expect(() => readOrigin(configured, 5174)).toThrow(
        /^ORIGIN must be an absolute http or https URL/,
      );
    },
  );
});
