import { describe, expect, it } from "vitest";
import { lensRoutes, serveLens } from "../../testing/lensSite.js";
import { checkLenses } from "../lens/index.js";
import articleView from "./articleView.js";
import entityLens from "./entityLens.js";
import factsView from "./factsView.js";

describe("entityLens", () => {
  it("declares a list route and one route per view, in their order, the first the class's home", () => {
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

  it("refuses a lens with no views, or a view key that would reorder or break its route", () => {
    const lens = { label: "Things", order: 1 } as const;

    expect(() =>
      entityLens({
        name: "things",
        url: "/things",
        class: "ex:Thing",
        lens,
        views: {},
      }),
    ).toThrow('The entity lens "things" has no views.');
    expect(() =>
      entityLens({
        name: "things",
        url: "/things",
        class: "ex:Thing",
        lens,
        views: { facts: factsView, 2: articleView },
      }),
    ).toThrow('has a view "2"');
  });

  it("makes a route table the engine accepts", () => {
    expect(() => checkLenses(lensRoutes)).not.toThrow();
  });

  it("answers 404 for a thing the graph does not have, and 200 for one it has", async () => {
    const missing = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/none")}`,
    );
    const found = await serveLens(
      `/notes/${encodeURIComponent("https://example.com/a")}`,
    );

    expect(missing.status).toBe(404);
    expect(found.status).toBe(200);
  });

  it("refuses to warm without a Relay environment", async () => {
    const { warmRoute, resolveRoute, createRouter } = await import(
      "@canonical/router-core"
    );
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
