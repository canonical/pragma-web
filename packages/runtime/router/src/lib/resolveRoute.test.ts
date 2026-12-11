import { describe, expect, it } from "vitest";
import createRouter from "./createRouter.js";
import resolveRoute from "./resolveRoute.js";
import route from "./route.js";
import type { StandardSchemaV1 } from "./types.js";

const pageSchema: StandardSchemaV1<{ page?: string }, { page: number }> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate(value) {
      const page = Number((value as { page?: string }).page ?? "1");

      return Number.isNaN(page)
        ? { issues: [{ message: "page must be a number" }] }
        : { value: { page } };
    },
  },
};

const routes = {
  home: route({ url: "/", content: () => "home" }),
  list: route({ url: "/list", search: pageSchema, content: () => "list" }),
  old: route({ url: "/old", redirect: "/", status: 301 }),
} as const;

const notFound = route({ url: "/not-found", content: () => "missing" });

describe("resolveRoute", () => {
  it("renders a matched route with 200 and its dehydrated state", () => {
    const answer = resolveRoute(createRouter(routes), "/?a=1");

    expect(answer).toMatchObject({
      kind: "render",
      status: 200,
      match: { kind: "route", name: "home" },
      state: { href: "/?a=1", kind: "route", routeId: "home", status: 200 },
    });
  });

  it("answers a static redirect route with its redirect", () => {
    expect(resolveRoute(createRouter(routes), "/old")).toEqual({
      kind: "redirect",
      status: 301,
      location: "/",
    });
  });

  it("renders the not-found route with 404", () => {
    const answer = resolveRoute(createRouter(routes, { notFound }), "/nope");

    expect(answer).toMatchObject({
      kind: "render",
      status: 404,
      match: { kind: "not-found" },
      state: { href: "/nope", kind: "not-found", routeId: null, status: 404 },
    });
  });

  it("renders 404 with an unmatched state when there is no not-found route", () => {
    expect(resolveRoute(createRouter(routes), "/nope")).toEqual({
      kind: "render",
      status: 404,
      match: null,
      state: { href: "/nope", kind: "unmatched", routeId: null, status: 404 },
    });
  });

  it("renders a rejected search with its status and no state", () => {
    expect(resolveRoute(createRouter(routes), "/list?page=x")).toEqual({
      kind: "render",
      status: 400,
      match: null,
      state: null,
    });
  });

  it("renders a path with malformed percent-encoding as a 400", () => {
    const router = createRouter({
      item: route({ url: "/items/:id", content: () => "item" }),
    });

    expect(resolveRoute(router, "/items/%E0%A4%A")).toEqual({
      kind: "render",
      status: 400,
      match: null,
      state: null,
    });
  });

  it("renders a malformed path no pattern decodes as a 400 too", () => {
    expect(resolveRoute(createRouter(routes), "/%E0%A4%A")).toMatchObject({
      kind: "render",
      status: 400,
    });
  });

  it("renders a path starting with // as that path, not another host", () => {
    expect(resolveRoute(createRouter(routes), "//evil.com/list")).toMatchObject(
      {
        kind: "render",
        status: 404,
      },
    );
  });

  it("rethrows an error that is not a status", () => {
    const router = createRouter(routes);
    const failure = new Error("broken");

    router.match = () => {
      throw failure;
    };

    expect(() => resolveRoute(router, "/")).toThrow(failure);
  });
});
