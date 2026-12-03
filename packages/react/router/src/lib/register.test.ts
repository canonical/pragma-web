import { type AnyRoute, createRouter, route } from "@canonical/router-core";
import { describe, expect, expectTypeOf, it } from "vitest";

interface TestRouteMeta {
  readonly lens?: { readonly label: string; readonly shortcut?: string };
  readonly lensOf?: string;
}

declare module "./register.js" {
  interface RouterRegister {
    meta: TestRouteMeta;
  }
}

const routes = {
  components: route({
    url: "/components",
    content: () => "components",
    meta: { lens: { label: "Components", shortcut: "1" } },
  }),
  component: route({
    url: "/components/:name",
    content: ({ params }) => params.name,
    meta: { lensOf: "components" },
  }),
  legacy: route({
    url: "/library",
    redirect: "/components",
    status: 301,
    meta: { lensOf: "components" },
  }),
};

describe("RouterRegister", () => {
  describe("meta", () => {
    it("checks meta written at the route() call", () => {
      void (() => {
        route({
          url: "/a",
          content: () => "a",
          // @ts-expect-error misspelt key
          meta: { lensof: "components" },
        });

        route({
          url: "/b",
          content: () => "b",
          // @ts-expect-error wrong value type
          meta: { lensOf: 1 },
        });

        route({
          url: "/c",
          redirect: "/a",
          status: 301,
          // @ts-expect-error misspelt key on a redirect route
          meta: { lensof: "components" },
        });
      });

      expect(routes.components.meta?.lens?.label).toBe("Components");
    });

    it("types meta read from definitions, the route map and matches", () => {
      const router = createRouter(routes);
      const match = router.match("/components/button");

      expectTypeOf(routes.components.meta).toEqualTypeOf<
        TestRouteMeta | undefined
      >();
      expectTypeOf(routes.legacy.meta).toEqualTypeOf<
        TestRouteMeta | undefined
      >();
      expectTypeOf(router.routes.component.meta).toEqualTypeOf<
        TestRouteMeta | undefined
      >();
      expectTypeOf(match?.route.meta).toEqualTypeOf<
        TestRouteMeta | undefined
      >();
      expectTypeOf<AnyRoute["meta"]>().toEqualTypeOf<
        TestRouteMeta | undefined
      >();

      const lensLabels = Object.values(router.routes).flatMap((entry) =>
        entry.meta?.lens ? [entry.meta.lens.label] : [],
      );

      expect(lensLabels).toEqual(["Components"]);
      expect(match?.route.meta?.lensOf).toBe("components");
    });

    it("keeps params and route names inferred", () => {
      const router = createRouter(routes);

      expectTypeOf(routes.component.parse("/components/button")).toEqualTypeOf<{
        readonly name: string;
      } | null>();
      expect(
        router.buildPath("component", { params: { name: "button" } }),
      ).toBe("/components/button");

      void (() => {
        // @ts-expect-error unknown route name
        router.buildPath("componentz");
      });
    });
  });
});
