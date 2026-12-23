import { describe, expect, it } from "vitest";
import answerFetches from "./answerFetches.js";
import requestRest from "./requestRest.js";

describe("requestRest", () => {
  it("asks one scenario's endpoint with the parameters", async () => {
    answerFetches(({ method, url }) =>
      Response.json({ method, url }, { status: 202 }),
    );
    await expect(requestRest("live", "size=5")).resolves.toEqual({
      status: 202,
      body: {
        method: "GET",
        url: "http://localhost/api/live/machines?size=5",
      },
    });
  });
});
