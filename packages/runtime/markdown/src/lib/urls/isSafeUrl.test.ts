import { describe, expect, it } from "vitest";
import isSafeUrl from "./isSafeUrl.js";

describe("isSafeUrl", () => {
  it.each(["https://example.com", "mailto:a@b.c", "/a", "./a:b", "#x:y", ""])(
    "accepts %j",
    (url) => {
      expect(isSafeUrl(url)).toBe(true);
    },
  );

  it.each([
    "javascript:x",
    "tel:+44",
    " https://example.com",
    "java\tscript:x",
  ])("refuses %j", (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });
});
