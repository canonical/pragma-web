import { describe, expect, it } from "vitest";
import buildUrl from "./buildUrl.js";
import { ROUTER_LOCAL_BASE } from "./constants.js";

describe("buildUrl", () => {
  it("reads a path against the local base", () => {
    const url = buildUrl("/users/42?tab=a#top");

    expect(url.origin).toBe(new URL(ROUTER_LOCAL_BASE).origin);
    expect(`${url.pathname}${url.search}${url.hash}`).toBe(
      "/users/42?tab=a#top",
    );
  });

  it("reads a path starting with // as a path, never as a host", () => {
    const url = buildUrl("//evil.com/catalog");

    expect(url.origin).toBe(new URL(ROUTER_LOCAL_BASE).origin);
    expect(url.pathname).toBe("//evil.com/catalog");
  });

  it("passes absolute URLs and URL instances through", () => {
    const instance = new URL("https://example.test/a");

    expect(buildUrl(instance)).toBe(instance);
    expect(buildUrl("http://example.test/b").href).toBe(
      "http://example.test/b",
    );
  });

  it("resolves a relative path against the local base", () => {
    expect(buildUrl("users").pathname).toBe("/users");
  });
});
