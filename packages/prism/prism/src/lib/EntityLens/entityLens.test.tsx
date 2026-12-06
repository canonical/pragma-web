import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import { lensRoutes } from "../../testing/lensSite.js";
import { checkLenses } from "../lens/index.js";
import entityLens from "./entityLens.js";
import { articleView, factsView } from "./views.js";

describe("entityLens", () => {
  it("declares a list route and one route per view, the first the class's home", () => {
    const routes = entityLens({
      name: "notes",
      url: "/notes",
      class: "ex:Note",
      lens: { label: "Notes", order: 1 },
      views: { facts: factsView, article: articleView },
    });

    expect(Object.keys(routes)).toEqual([
      "notes",
      "notes:facts",
      "notes:article",
    ]);
    expect(routes.notes.url).toBe("/notes");
    expect(routes.notes.meta).toEqual({ lens: { label: "Notes", order: 1 } });
    expect(routes["notes:facts"].url).toBe("/notes/:uri");
    expect(routes["notes:facts"].meta).toEqual({
      lensOf: "notes",
      home: "ex:Note",
    });
    expect(routes["notes:article"].url).toBe("/notes/:uri/article");
    expect(routes["notes:article"].meta).toEqual({ lensOf: "notes" });
    expect(routes["notes:facts"].wrappers).toHaveLength(1);
    expect(routes["notes:facts"].wrappers[0]).toBe(
      routes["notes:article"].wrappers[0],
    );
  });

  it("shows a thing's facts when no views are given", () => {
    const routes = entityLens({
      name: "things",
      url: "/things",
      class: "ex:Thing",
      lens: { label: "Things", order: 1 },
    });

    expect(Object.keys(routes)).toEqual(["things", "things:facts"]);
  });

  it("refuses a lens with no views", () => {
    expect(() =>
      entityLens({
        name: "things",
        url: "/things",
        class: "ex:Thing",
        lens: { label: "Things", order: 1 },
        views: {},
      }),
    ).toThrow('The entity lens "things" has no views.');
  });

  it("makes a route table the engine accepts", () => {
    expect(() => checkLenses(lensRoutes)).not.toThrow();
  });

  it("refuses to warm without a Relay environment", async () => {
    const router = createRouter(lensRoutes, { context: undefined as never });
    const errors: unknown[] = [];

    await warmRoute(resolveRoute(router, "/notes"), {
      signal: new AbortController().signal,
      context: { other: true },
      onError: (error) => errors.push(error),
    });

    expect(String(errors[0])).toContain(
      "A lens route was warmed without a Relay environment",
    );
  });
});
