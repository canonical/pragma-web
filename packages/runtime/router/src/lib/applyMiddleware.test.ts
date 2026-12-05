import { describe, expect, it } from "vitest";
import applyMiddleware from "./applyMiddleware.js";
import route from "./route.js";
import type { RouteMiddleware, StandardSchemaV1 } from "./types.js";

const wrapContent =
  (label: string): RouteMiddleware =>
  (currentRoute) => {
    const content = currentRoute.content;

    if (!content) {
      return currentRoute;
    }

    return {
      ...currentRoute,
      content: (props) => `${label}(${String(content(props))})`,
    };
  };

const prefixUrl: RouteMiddleware = (currentRoute) => ({
  ...currentRoute,
  url: `/api${currentRoute.url}`,
});

describe("applyMiddleware", () => {
  it("composes middleware from outermost to innermost based on array order", () => {
    const baseRoute = route({
      url: "/demo",
      content: () => "content",
    });

    const [enhancedRoute] = applyMiddleware([baseRoute] as const, [
      wrapContent("A"),
      wrapContent("B"),
    ]);

    expect(
      enhancedRoute.content({
        params: {},
        search: {},
      }),
    ).toBe("A(B(content))");
  });

  it("middleware can annotate routes via meta", () => {
    const publicRoute = route({
      url: "/public",
      content: () => "public",
    });

    const protectedRoute = route({
      url: "/dashboard",
      content: () => "dashboard",
      meta: { auth: true },
    });

    const withLogging: RouteMiddleware = (currentRoute) => ({
      ...currentRoute,
      meta: { ...currentRoute.meta, logged: true },
    });

    const [enhanced1, enhanced2] = applyMiddleware(
      [publicRoute, protectedRoute] as const,
      [withLogging],
    );

    expect(enhanced1.meta).toEqual({ logged: true });
    expect(enhanced2.meta).toEqual({ auth: true, logged: true });
  });

  it("rebuilds parse and render from the transformed url pattern", () => {
    const baseRoute = route({
      url: "/users/:id",
      content: () => "user",
    });

    const [enhanced] = applyMiddleware([baseRoute] as const, [prefixUrl]);

    // parse should use the new URL pattern
    expect(enhanced.parse("/api/users/42")).toEqual({ id: "42" });
    expect(enhanced.parse("/users/42")).toBeNull();

    // render should use the new URL pattern
    expect(enhanced.render({ id: "42" })).toBe("/api/users/42");
  });

  it("returns the original route when no middleware is provided", () => {
    const baseRoute = route({
      url: "/demo",
      content: () => "content",
    });

    const [unchangedRoute] = applyMiddleware([baseRoute] as const, []);

    expect(unchangedRoute).toBe(baseRoute);
  });

  it("preserves params schema validation in rebuilt codecs", () => {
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

    const baseRoute = route({
      url: "/users/:id",
      params: numericIdSchema,
      content: ({ params }) => String(params.id),
    });

    const [enhanced] = applyMiddleware([baseRoute] as const, [prefixUrl]);

    expect(enhanced.parse("/api/users/42")).toEqual({ id: 42 });
    expect(enhanced.parse("/api/users/abc")).toBeNull();
    expect(enhanced.render({ id: 42 })).toBe("/api/users/42");
  });
});
