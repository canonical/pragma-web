import { describe, expect, it } from "vitest";
import { MACHINES_QUERY_TEXT } from "../examples/machines/api/index.js";
import answerFetches from "./answerFetches.js";
import requestGraphQL from "./requestGraphQL.js";

describe("requestGraphQL", () => {
  it("posts the machines query with the variables", async () => {
    answerFetches(async (request) =>
      Response.json({ url: request.url, sent: await request.json() }),
    );
    await expect(requestGraphQL("live", { first: 2 })).resolves.toEqual({
      status: 200,
      body: {
        url: "http://localhost/graphql/live",
        sent: {
          query: MACHINES_QUERY_TEXT,
          operationName: "MachinesQuery",
          variables: { first: 2 },
        },
      },
    });
  });
});
