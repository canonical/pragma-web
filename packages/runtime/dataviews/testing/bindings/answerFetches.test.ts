import { describe, expect, it, vi } from "vitest";
import answerFetches from "./answerFetches.js";

describe("answerFetches", () => {
  it("answers each fetch as the function does, given the request sent", async () => {
    answerFetches(({ method, url }) => Response.json({ method, url }));
    const answer = await fetch("http://localhost/machines", { method: "POST" });
    expect(await answer.json()).toEqual({
      method: "POST",
      url: "http://localhost/machines",
    });
  });

  it("gives fetch back once the test finishes", () => {
    expect(vi.isMockFunction(globalThis.fetch)).toBe(false);
  });
});
