import {
  createMemoryAdapter,
  createRouter,
  route,
} from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import navigateByName from "./navigateByName.js";

const routes = {
  home: route({ url: "/", content: () => null }),
  term: route({ url: "/terms/:term", content: () => null }),
} as const;

describe("navigateByName", () => {
  it("navigates to a route named at run time, with its params", async () => {
    const router = createRouter(routes, { adapter: createMemoryAdapter("/") });

    navigateByName(router, "term", { term: "ds:Tier" });

    await expect
      .poll(() => router.getState().location.pathname)
      .toBe("/terms/ds%3ATier");
  });
});
