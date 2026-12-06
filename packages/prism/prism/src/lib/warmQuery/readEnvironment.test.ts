import { describe, expect, it } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import readEnvironment from "./readEnvironment.js";

describe("readEnvironment", () => {
  it("reads the Relay environment from the router's context", () => {
    const environment = createTestEnvironment();

    expect(readEnvironment({ environment })).toBe(environment);
  });

  it.each([
    ["no context", undefined],
    ["a context without one", { other: true }],
    ["something else under its name", { environment: {} }],
  ])("throws with %s", (_case, context) => {
    expect(() => readEnvironment(context)).toThrow(
      "A lens route was warmed without a Relay environment",
    );
  });
});
