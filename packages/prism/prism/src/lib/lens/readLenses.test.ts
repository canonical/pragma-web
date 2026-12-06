import { route } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import { checkLenses, readLenses } from "./readLenses.js";

const routes = {
  components: route({
    url: "/components",
    content: () => null,
    meta: { lens: { label: "Components", order: 1 } },
  }),
};

describe("readLenses", () => {
  it("builds each caller's addresses, whoever read the route table first", () => {
    checkLenses(routes);

    expect(readLenses(routes, (name) => `/one/${name}`)[0]?.href).toBe(
      "/one/components",
    );
    expect(readLenses(routes, (name) => `/two/${name}`)[0]?.href).toBe(
      "/two/components",
    );
  });

  it("checks a route table once", () => {
    expect(checkLenses(routes)).toBe(checkLenses(routes));
  });
});
