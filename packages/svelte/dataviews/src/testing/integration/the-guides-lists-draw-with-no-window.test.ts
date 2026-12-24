import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { buildMachine, machines } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import { loadServerPage } from "../../../testing/index.js";

// This file names no environment, so it runs as a server does.
describe("the guide's lists draw with no window", () => {
  it("lists the rows the provider holds, and draws no control a script must drive", async () => {
    expect(typeof window).toBe("undefined");
    const render = await loadServerPage("renderGuidePage");

    const markup = render({
      provider: createDataViewsProvider({
        collection: machines,
        source: createArraySource({
          rows: [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")],
          collection: machines,
        }),
      }),
      show: ["plain", "status", "standalone"],
    });

    expect(markup.split("<li>")).toHaveLength(7);
    expect(markup.split("alpha")).toHaveLength(4);
    expect(markup).not.toContain("<input");
    expect(markup).not.toContain("<button");
  });
});
