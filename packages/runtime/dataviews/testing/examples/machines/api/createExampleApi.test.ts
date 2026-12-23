import { describe, expect, it } from "vitest";
import createExampleApi from "./createExampleApi.js";

const answer = createExampleApi([{ id: "a", name: "alpha" }]);

/** A request to the GraphQL endpoint of one scenario, with a body as text. */
const createGraphQLRequest = (scenario: string, body: string): Request =>
  new Request(`http://localhost/graphql/${scenario}`, { method: "POST", body });

describe("createExampleApi", () => {
  it("answers both endpoints from the records, under any prefix", async () => {
    const rest = await answer(
      new Request("https://example.com/base/api/live/machines"),
    );
    expect(await rest.json()).toMatchObject({ items: [{ id: "a" }] });
    const graphQL = await answer(
      createGraphQLRequest(
        "live",
        JSON.stringify({
          operationName: "MachinesQuery",
          variables: { first: 1 },
        }),
      ),
    );
    expect(await graphQL.json()).toMatchObject({
      data: { machines: { edges: [{ node: { id: "a" } }] } },
    });
  });

  it("reads a query sent without variables as one that names none", async () => {
    const graphQL = await answer(
      createGraphQLRequest(
        "live",
        JSON.stringify({ operationName: "MachinesQuery" }),
      ),
    );
    expect(await graphQL.json()).toHaveProperty("errors");
  });

  it.each([
    ["GET", "/machines"],
    ["GET", "/api/lost/machines"],
    ["GET", "/graphql/live"],
    ["POST", "/api/live/machines"],
  ])("answers 404 to %s %s", async (method, path) => {
    const refused = await answer(
      new Request(`http://localhost${path}`, { method }),
    );
    expect(refused.status).toBe(404);
    expect(await refused.json()).toEqual({
      reason: `no endpoint serves ${method} ${path}`,
    });
  });

  it.each(["not JSON", "null", "{}", '{"operationName":"Other"}'])(
    "refuses a GraphQL body that asks for no machines: %s",
    async (body) => {
      const refused = await answer(createGraphQLRequest("live", body));
      expect(refused.status).toBe(400);
      expect(await refused.json()).toEqual({
        reason: "this endpoint answers MachinesQuery alone",
      });
    },
  );

  it("never answers the scenario that is unanswered", async () => {
    let settled = false;
    for (const held of [
      new Request("http://localhost/api/unanswered/machines"),
      createGraphQLRequest("unanswered", "{}"),
    ]) {
      answer(held).finally(() => {
        settled = true;
      });
    }
    // Two requests sent behind them, one after the other, are answered.
    for (const _ of [1, 2]) {
      const live = await answer(
        new Request("http://localhost/api/live/machines"),
      );
      expect(live.status).toBe(200);
    }
    expect(settled).toBe(false);
  });
});
