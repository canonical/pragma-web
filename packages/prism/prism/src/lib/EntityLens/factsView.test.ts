import { describe, expect, it } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import { EntityFacts } from "./common/index.js";
import factsView from "./factsView.js";

describe("factsView", () => {
  it("draws the facts and fetches them ahead of the page", async () => {
    const environment = createTestEnvironment();

    expect(factsView.label).toBe("Facts");
    expect(factsView.content).toBe(EntityFacts);
    await expect(
      factsView.warm("https://example.com/a", {
        environment,
        signal: new AbortController().signal,
      }),
    ).resolves.toBeUndefined();
    expect(
      environment.getStore().getSource().get("https://example.com/a"),
    ).toBeTruthy();
  });
});
