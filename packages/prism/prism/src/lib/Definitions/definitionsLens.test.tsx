import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import { definitionsRoutes } from "../../testing/definitionsSite.js";
import { createTestEnvironment } from "../../testing/graph/index.js";
import { checkLenses } from "../lens/index.js";
import definitionsLens from "./definitionsLens.js";

async function warm(url: string) {
  const context = { environment: createTestEnvironment() };
  const router = createRouter(definitionsRoutes, { context });

  return warmRoute(resolveRoute(router, url), {
    signal: new AbortController().signal,
    context,
  });
}

describe("definitionsLens", () => {
  it("declares the list, a term's page and the overview", () => {
    const routes = definitionsLens({
      name: "terms",
      url: "/terms",
      lens: { label: "Terms", order: 2 },
    });

    expect(Object.keys(routes)).toEqual([
      "terms",
      "terms:term",
      "terms:overview",
    ]);
    expect(routes.terms.url).toBe("/terms");
    expect(routes.terms.meta).toEqual({ lens: { label: "Terms", order: 2 } });
    expect(routes["terms:term"].url).toBe("/terms/:term");
    expect(routes["terms:term"].meta).toEqual({ lensOf: "terms" });
    expect(routes["terms:overview"].url).toBe("/terms/overview");
    expect(routes["terms:overview"].meta).toEqual({ lensOf: "terms" });
    // The list and a term share the frame; the overview takes the whole row.
    expect(routes.terms.wrappers).toHaveLength(1);
    expect(routes.terms.wrappers[0]).toBe(routes["terms:term"].wrappers[0]);
    expect(routes["terms:overview"].wrappers).toHaveLength(0);
  });

  it("makes a route table the engine accepts", () => {
    expect(() => checkLenses(definitionsRoutes)).not.toThrow();
  });

  it.each([
    ["the list", "/definitions"],
    ["a class", "/definitions/ds:Component"],
    ["a property", "/definitions/https%3A%2F%2Fds.canonical.com%2Ftier"],
    ["the overview", "/definitions/overview"],
  ])("answers 200 for %s", async (_page, url) => {
    expect((await warm(url)).status).toBe(200);
  });

  it("answers 404 for a term the graph does not have", async () => {
    expect((await warm("/definitions/ds:Nothing")).status).toBe(404);
  });
});
