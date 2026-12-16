import { describe, expect, it } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import articleView from "./articleView.js";
import { EntityArticle } from "./common/index.js";

describe("articleView", () => {
  it("draws the article and fetches its text ahead of the page", async () => {
    const environment = createTestEnvironment();

    expect(articleView.label).toBe("Article");
    expect(articleView.content).toBe(EntityArticle);
    await expect(
      articleView.warm("https://example.com/a", {
        environment,
        signal: new AbortController().signal,
      }),
    ).resolves.toBeUndefined();
    expect(
      environment.getStore().getSource().get("https://example.com/a"),
    ).toBeTruthy();
  });
});
