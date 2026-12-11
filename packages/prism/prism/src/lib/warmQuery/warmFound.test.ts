import { StatusResponse } from "@canonical/router-core";
import { describe, expect, it } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import { type PrismEntityQuery, prismEntityQuery } from "../graphql/index.js";
import warmFound from "./warmFound.js";

const isFound = (answer: PrismEntityQuery["response"]) => answer.node != null;

describe("warmFound", () => {
  it("fetches the answer and settles when it names something", async () => {
    const environment = createTestEnvironment();

    await expect(
      warmFound<PrismEntityQuery>(
        environment,
        prismEntityQuery,
        { uri: "https://ds.canonical.com/Button" },
        isFound,
      ),
    ).resolves.toBeUndefined();
  });

  it("answers 404 when the graph has nothing at the address", async () => {
    const environment = createTestEnvironment();
    const warm = warmFound<PrismEntityQuery>(
      environment,
      prismEntityQuery,
      { uri: "https://example.com/none" },
      isFound,
    );

    await expect(warm).rejects.toBeInstanceOf(StatusResponse);
    await expect(warm).rejects.toMatchObject({ status: 404 });
  });

  it("rejects with the fetch's error when the graph fails", async () => {
    const environment = createTestEnvironment({
      hold: () => Promise.reject(new Error("down")),
    });

    await expect(
      warmFound<PrismEntityQuery>(
        environment,
        prismEntityQuery,
        { uri: "https://example.com/none" },
        isFound,
      ),
    ).rejects.toThrow("down");
  });

  it("decides nothing once the navigation is abandoned", async () => {
    const environment = createTestEnvironment({
      hold: () => new Promise(() => {}),
    });
    const controller = new AbortController();
    const warm = warmFound<PrismEntityQuery>(
      environment,
      prismEntityQuery,
      { uri: "https://example.com/none" },
      isFound,
      { signal: controller.signal },
    );

    controller.abort();

    await expect(warm).resolves.toBeUndefined();
  });
});
