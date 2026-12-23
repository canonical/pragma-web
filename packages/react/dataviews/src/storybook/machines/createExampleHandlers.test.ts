import { describe, expect, it } from "vitest";
import {
  MOCK_API_ORIGIN,
  serveMockApi,
  watchMockRequest,
} from "../../../testing/index.js";
import createExampleHandlers from "./createExampleHandlers.js";

const server = serveMockApi(createExampleHandlers());

/** Ask the REST endpoint of one scenario for its first machine. */
const requestRest = (scenario: string, init?: RequestInit): Promise<Response> =>
  fetch(new URL(`/api/${scenario}/machines?size=1`, MOCK_API_ORIGIN), init);

/** Ask the GraphQL endpoint of one scenario for its first machine. */
const requestGraphQL = (
  scenario: string,
  init?: RequestInit,
): Promise<Response> =>
  fetch(new URL(`/graphql/${scenario}`, MOCK_API_ORIGIN), {
    ...init,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      operationName: "MachinesQuery",
      variables: { first: 1 },
    }),
  });

describe("createExampleHandlers", () => {
  it("serves the REST endpoint", async () => {
    const live = await requestRest("live");
    expect(await live.json()).toMatchObject({ items: [{ id: "m-01" }] });
    expect((await requestRest("down")).status).toBe(503);
  });

  it("serves the GraphQL endpoint", async () => {
    const live = await requestGraphQL("live");
    expect(await live.json()).toMatchObject({
      data: { machines: { edges: [{ node: { id: "m-01" } }] } },
    });
    const down = await requestGraphQL("down");
    expect(await down.json()).toHaveProperty("errors");
  });

  it.each([
    ["REST", "/api/unanswered/machines", requestRest],
    ["GraphQL", "/graphql/unanswered", requestGraphQL],
  ] as const)(
    "never answers the unanswered scenario of the %s endpoint",
    async (_name, path, send) => {
      const watch = watchMockRequest(server, path);
      const abandoned = new AbortController();
      let settled = false;
      const request = send("unanswered", { signal: abandoned.signal });
      const settle = () => {
        settled = true;
      };
      request.then(settle, settle);
      try {
        await watch.received;
        // Two requests sent behind it, one after the other, are answered,
        // and the server still holds it: it was received and never answered.
        for (const _ of [1, 2]) {
          expect((await send("live")).status).toBe(200);
        }
        expect(watch.hasEnded()).toBe(false);
        expect(settled).toBe(false);
      } finally {
        abandoned.abort();
        watch.stop();
      }
      await expect(request).rejects.toMatchObject({ name: "AbortError" });
    },
  );
});
