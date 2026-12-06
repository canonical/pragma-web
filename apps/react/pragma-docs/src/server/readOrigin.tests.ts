import { afterEach, describe, expect, it, vi } from "vitest";
import readOrigin from "./readOrigin.js";

describe("readOrigin", () => {
  it("defaults to localhost on the port", () => {
    expect(readOrigin(undefined, 5174)).toBe("http://localhost:5174");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps only the origin of ORIGIN, and warns that it cut the rest", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(readOrigin("https://example.com/base/?a=1#top", 5174)).toBe(
      "https://example.com",
    );
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(
      'ORIGIN "https://example.com/base/?a=1#top" names more than an origin; using https://example.com.',
    );
  });

  it.each(["https://example.com", "https://example.com/"])(
    "does not warn for the origin %j",
    (configured) => {
      const warn = vi.spyOn(console, "warn");

      expect(readOrigin(configured, 5174)).toBe("https://example.com");
      expect(warn).not.toHaveBeenCalled();
    },
  );

  it.each(["/", "example.com", "ftp://example.com", ""])(
    "fails with a clear message for %j",
    (configured) => {
      expect(() => readOrigin(configured, 5174)).toThrow(
        /^ORIGIN must be an absolute http or https URL/,
      );
    },
  );
});
