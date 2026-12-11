import { describe, expect, expectTypeOf, it } from "vitest";
import createRouter from "./createRouter.js";
import route from "./route.js";
import type { RouteMeta, StandardSchemaV1 } from "./types.js";
import wrapper from "./wrapper.js";

describe("route", () => {
  it("round-trips params through render and parse", () => {
    const userRoute = route({
      url: "/users/:userId/posts/:postId",
      content: ({ params }) => `${params.userId}:${params.postId}`,
    });

    const renderedPath = userRoute.render({ userId: "42", postId: "99" });

    expect(renderedPath).toBe("/users/42/posts/99");
    expect(userRoute.parse(renderedPath)).toEqual({
      userId: "42",
      postId: "99",
    });
  });

  it("returns null when a pathname does not match", () => {
    const userRoute = route({
      url: "/users/:userId",
      content: ({ params }) => params.userId,
    });

    expect(userRoute.parse("/settings")).toBeNull();
    expect(userRoute.parse("/posts/42")).toBeNull();
  });

  it("parses both URL instances and absolute URL strings", () => {
    const userRoute = route({
      url: "/users/:userId",
      content: ({ params }) => params.userId,
    });

    expect(userRoute.parse(new URL("https://example.com/users/42"))).toEqual({
      userId: "42",
    });
    expect(userRoute.parse("https://example.com/users/encoded%20name")).toEqual(
      {
        userId: "encoded name",
      },
    );
  });

  it("supports root routes and throws when a required param is missing", () => {
    const homeRoute = route({
      url: "/",
      content: () => "home",
    });

    const userRoute = route({
      url: "/users/:userId",
      content: ({ params }) => params.userId,
    });

    expect(homeRoute.parse("/")).toEqual({});
    expect(() => {
      userRoute.render({} as never);
    }).toThrow("Missing route param 'userId' for '/users/:userId'.");
  });

  it("constructs static redirect routes", () => {
    const legacyLayout = wrapper({
      id: "legacy:layout",
      component: ({ children }) => children,
    });

    const legacyRoute = route({
      url: "/old-blog/:slug",
      redirect: "/articles/:slug",
      status: 301,
      wrappers: [legacyLayout] as const,
    });

    expect(legacyRoute.redirect).toBe("/articles/:slug");
    expect(legacyRoute.status).toBe(301);
    expect(legacyRoute.wrappers).toEqual([legacyLayout]);
    expect(legacyRoute.parse("/old-blog/intro")).toEqual({ slug: "intro" });
    expect(legacyRoute.render({ slug: "intro" })).toBe("/old-blog/intro");
  });

  it("defaults redirect route wrappers to an empty list", () => {
    const legacyRoute = route({
      url: "/legacy",
      redirect: "/modern",
      status: 308,
    });

    expect(legacyRoute.wrappers).toEqual([]);
  });

  it("applies a params schema in parse and serializes its output in render", () => {
    const numericIdSchema: StandardSchemaV1<unknown, { readonly id: number }> =
      {
        "~standard": {
          version: 1,
          vendor: "router-test",
          validate(value) {
            const raw = value as { id?: string };
            const id = Number(raw.id);

            return Number.isInteger(id)
              ? { value: { id } }
              : { issues: [{ message: "id must be an integer" }] };
          },
        },
      };

    const userRoute = route({
      url: "/users/:id",
      params: numericIdSchema,
      content: ({ params }) => String(params.id),
    });

    // parse validates and coerces; rejection is a non-match, not an error.
    expect(userRoute.parse("/users/42")).toEqual({ id: 42 });
    expect(userRoute.parse("/users/abc")).toBeNull();

    // render serializes the schema's output values back into the pattern.
    expect(userRoute.render({ id: 42 })).toBe("/users/42");
  });

  describe("meta", () => {
    it("carries meta verbatim on data and redirect routes", () => {
      const meta = { label: "Docs", order: 1 };
      const docsRoute = route({ url: "/docs", content: () => "docs", meta });
      const legacyRoute = route({
        url: "/old-docs",
        redirect: "/docs",
        status: 301,
        meta,
      });

      expect(docsRoute.meta).toBe(meta);
      expect(legacyRoute.meta).toBe(meta);
    });

    it("types meta as a readonly record when no shape is registered", () => {
      const docsRoute = route({
        url: "/docs",
        content: () => "docs",
        meta: { label: "Docs", anything: [1, 2] },
      });
      const legacyRoute = route({
        url: "/old-docs",
        redirect: "/docs",
        status: 301,
        meta: { label: "Legacy" },
      });
      const router = createRouter({ docs: docsRoute, legacy: legacyRoute });
      const match = router.match("/docs");

      expectTypeOf<RouteMeta>().toEqualTypeOf<
        Readonly<Record<string, unknown>>
      >();
      expectTypeOf(docsRoute.meta).toEqualTypeOf<RouteMeta | undefined>();
      expectTypeOf(legacyRoute.meta).toEqualTypeOf<RouteMeta | undefined>();
      expectTypeOf(router.routes.docs.meta).toEqualTypeOf<
        RouteMeta | undefined
      >();
      expectTypeOf(match?.route.meta).toEqualTypeOf<RouteMeta | undefined>();
      expect(match?.route.meta).toEqual({ label: "Docs", anything: [1, 2] });
    });
  });
});
