import { describe, expect, it } from "vitest";
import { matchPath } from "./pathUtils.js";

describe("matchPath", () => {
  it("returns the decoded raw params of a matching URL", () => {
    expect(
      matchPath(
        "/users/:id/posts/:slug",
        new URL("http://x/users/a%20b/posts/c"),
      ),
    ).toEqual({ id: "a b", slug: "c" });
  });

  it("matches the rest of the path with a trailing wildcard", () => {
    expect(matchPath("/docs/*", new URL("http://x/docs/a/b"))).toEqual({});
  });

  it("returns null when the URL does not match", () => {
    expect(matchPath("/users/:id", new URL("http://x/teams/1"))).toBeNull();
    expect(matchPath("/users/:id", new URL("http://x/users"))).toBeNull();
    expect(matchPath("/users", new URL("http://x/users/1"))).toBeNull();
  });
});
