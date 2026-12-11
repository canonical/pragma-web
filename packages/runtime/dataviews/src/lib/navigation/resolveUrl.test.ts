import { describe, expect, it } from "vitest";
import resolveUrl from "./resolveUrl.js";

describe("resolveUrl", () => {
  it("copies a URL instance", () => {
    const given = new URL("https://example.com/machines?q=yak");
    const resolved = resolveUrl(given);
    expect(resolved).not.toBe(given);
    expect(resolved.href).toBe(given.href);
  });

  it("reads an absolute string as it is, and a path against a local base", () => {
    expect(resolveUrl("https://example.com/m?q=a").host).toBe("example.com");
    expect(resolveUrl("/machines?q=yak").pathname).toBe("/machines");
  });
});
