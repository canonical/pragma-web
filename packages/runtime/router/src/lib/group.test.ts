import { describe, expect, expectTypeOf, it } from "vitest";
import createRouter from "./createRouter.js";
import group from "./group.js";
import route from "./route.js";
import type { ParamsOf, WrapperDefinition } from "./types.js";
import wrapper from "./wrapper.js";

describe("group", () => {
  describe("runtime", () => {
    const appLayout = wrapper({
      id: "app:layout",
      component: ({ children }) => children,
    });

    const sectionLayout = wrapper({
      id: "section:layout",
      component: ({ children }) => children,
    });

    it("prepends the wrapper to every route and keeps each name", () => {
      const grouped = group(appLayout, {
        profile: route({ url: "/settings/profile", content: () => "profile" }),
        billing: route({ url: "/settings/billing", content: () => "billing" }),
      });

      expect(Object.keys(grouped)).toEqual(["profile", "billing"]);
      expect(grouped.profile.wrappers.at(0)).toBe(appLayout);
      expect(grouped.billing.wrappers.at(0)).toBe(appLayout);
    });

    it("preserves the existing wrapper order after the new wrapper", () => {
      const grouped = group(appLayout, {
        section: route({
          url: "/section",
          content: () => "section",
          wrappers: [sectionLayout] as const,
        }),
      });

      expect(grouped.section.wrappers).toEqual([appLayout, sectionLayout]);
    });

    it("stacks nested record groups outermost first", () => {
      const section = route({ url: "/section", content: () => "section" });

      const grouped = group(appLayout, group(sectionLayout, { section }));

      expect(grouped.section.wrappers).toEqual([appLayout, sectionLayout]);
    });

    it("keeps each route's parse and render", () => {
      const grouped = group(appLayout, {
        user: route({ url: "/users/:id", content: () => "user" }),
      });

      expect(grouped.user.parse("/users/7")).toEqual({ id: "7" });
      expect(grouped.user.render({ id: "7" })).toBe("/users/7");
    });

    it("returns an empty record for an empty record", () => {
      expect(group(appLayout, {})).toEqual({});
    });

    it("drops symbol keys, as its type does", () => {
      const hidden = Symbol("hidden");
      const grouped = group(appLayout, {
        home: route({ url: "/", content: () => "home" }),
        [hidden]: route({ url: "/hidden", content: () => "hidden" }),
      });

      expect(Object.getOwnPropertySymbols(grouped)).toEqual([]);
      expect(Object.keys(grouped)).toEqual(["home"]);
      expectTypeOf<keyof typeof grouped>().toEqualTypeOf<"home">();
    });

    it("leaves the input record and its routes untouched", () => {
      const input = {
        section: route({
          url: "/section",
          content: () => "section",
          wrappers: [sectionLayout] as const,
        }),
      };

      const grouped = group(appLayout, input);

      expect(grouped).not.toBe(input);
      expect(grouped.section).not.toBe(input.section);
      expect(input.section.wrappers).toEqual([sectionLayout]);
    });
  });

  describe("types", () => {
    // Distinct rendered types make wrapper order visible to the type system:
    // two wrappers of the same rendered type are indistinguishable.
    const appLayout = wrapper<string>({
      id: "app:layout",
      component: ({ children }) => children,
    });
    const sectionLayout = wrapper<number>({
      id: "section:layout",
      component: ({ children }) => children,
    });

    // Declared before the call, as a domain's route record is. A `route()`
    // call written inline in `group(...)` takes its wrappers type from the
    // record's contextual type, so its tail widens to `AnyWrapper[]`.
    const routes = {
      profile: route({ url: "/profile", content: () => "profile" }),
      user: route({ url: "/users/:id", content: () => "user" }),
      section: route({
        url: "/section",
        content: () => "section",
        wrappers: [sectionLayout] as const,
      }),
    };
    const grouped = group(appLayout, routes);

    it("keeps each literal key of a route record", () => {
      expectTypeOf<keyof typeof grouped>().toEqualTypeOf<
        "profile" | "user" | "section"
      >();
    });

    it("prepends the wrapper to each route's wrapper tuple", () => {
      expectTypeOf<(typeof grouped)["user"]["wrappers"]>().toEqualTypeOf<
        readonly [WrapperDefinition<string>]
      >();
      expectTypeOf<(typeof grouped)["section"]["wrappers"]>().toEqualTypeOf<
        readonly [WrapperDefinition<string>, WrapperDefinition<number>]
      >();
    });

    it("keeps each route's own params", () => {
      expectTypeOf<ParamsOf<(typeof grouped)["user"]>>().toEqualTypeOf<{
        readonly id: string;
      }>();
    });

    it("stacks nested record groups outermost first", () => {
      const section = route({ url: "/section", content: () => "section" });
      const nested = group(appLayout, group(sectionLayout, { section }));

      expectTypeOf<(typeof nested)["section"]["wrappers"]>().toEqualTypeOf<
        readonly [WrapperDefinition<string>, WrapperDefinition<number>]
      >();
    });

    it("types navigate, buildPath and warm by name from a grouped record", () => {
      void (() => {
        const router = createRouter({ ...grouped });

        router.buildPath("user", { params: { id: "1" } });
        router.navigate("profile");
        router.warm("user", { params: { id: "1" } });

        // @ts-expect-error — the grouped record declares no route named 'nope'
        router.buildPath("nope");
        // @ts-expect-error — a params route requires its options argument
        router.buildPath("user");
        // @ts-expect-error — a params route requires its options argument
        router.navigate("user");
        // @ts-expect-error — the param is named 'id'
        router.warm("user", { params: { slug: "1" } });
      });
    });

    it("rejects a record holding a value that is not a route", () => {
      void (() => {
        // @ts-expect-error — a string is not a route
        group(appLayout, { home: "nope" });
        // @ts-expect-error — a list of routes is not a route record
        group(appLayout, [route({ url: "/", content: () => "home" })]);
      });
    });
  });
});
