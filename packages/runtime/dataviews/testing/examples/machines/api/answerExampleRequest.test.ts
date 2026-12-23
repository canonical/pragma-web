import { describe, expect, it } from "vitest";
import { storyMachines } from "../fixtures.js";
import answerExampleRequest from "./answerExampleRequest.js";

describe("answerExampleRequest", () => {
  it("serves the example machines", async () => {
    const answer = await answerExampleRequest(
      new Request("https://example.com/api/live/machines"),
    );
    expect(await answer.json()).toMatchObject({
      matched: storyMachines.length,
    });
  });
});
