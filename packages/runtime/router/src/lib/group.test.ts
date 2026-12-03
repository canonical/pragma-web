import { describe, expect, expectTypeOf, it } from "vitest";
import createRouter from "./createRouter.js";
import group from "./group.js";
import route from "./route.js";
import type { GroupedRoutes, ParamsOf, WrapperDefinition } from "./types.js";
import wrapper from "./wrapper.js";

describe("group", () => {
  describe("over a route tuple", () => {
    it("prepends a wrapper to each route without nesting route trees", () => {
      const settingsLayout = wrapper({
        id: "settings:layout",
        component: ({ children }) => children,
      });

      const settingsRoutes = group(settingsLayout, [
        route({
          url: "/settings/profile",
          content: () => "profile",
        }),
        route({
          url: "/settings/billing",
          content: () => "billing",
        }),
      ] as const);

      expect(settingsRoutes).toHaveLength(2);
      expect(settingsRoutes.at(0)?.wrappers.at(0)).toBe(settingsLayout);
      expect(settingsRoutes.at(1)?.wrappers.at(0)).toBe(settingsLayout);
    });

    it("preserves existing wrapper order after prepending a new wrapper", () => {
      const appLayout = wrapper({
        id: "app:layout",
        component: ({ children }) => children,
      });

      const sectionLayout = wrapper({
        id: "section:layout",
        component: ({ children }) => children,
      });

      const sectionRoute = route({
        url: "/section",
        content: () => "section",
        wrappers: [sectionLayout] as const,
      });

      const [groupedRoute] = group(appLayout, [sectionRoute] as const);

      expect(groupedRoute.wrappers).toEqual([appLayout, sectionLayout]);
    });
  });

  describe("over a route record", () => {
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

    const grouped = group(appLayout, {
      profile: route({ url: "/profile", content: () => "profile" }),
      user: route({ url: "/users/:id", content: () => "user" }),
      section: route({
        url: "/section",
        content: () => "section",
        wrappers: [sectionLayout] as const,
      }),
    });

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
      const nested = group(
        appLayout,
        group(sectionLayout, {
          section: route({ url: "/section", content: () => "section" }),
        }),
      );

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

    it("still resolves a tuple to the tuple overload", () => {
      const home = route({ url: "/", content: () => "home" });
      const user = route({ url: "/users/:id", content: () => "user" });

      expectTypeOf(group(appLayout, [home, user] as const)).toEqualTypeOf<
        GroupedRoutes<typeof appLayout, readonly [typeof home, typeof user]>
      >();
    });

    it("rejects a value that is neither a route tuple nor a route record", () => {
      void (() => {
        // @ts-expect-error — a string is not a route
        group(appLayout, { home: "nope" });
      });
    });
  });
});
