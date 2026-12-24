import { describe, expect, it } from "vitest";
import createExampleHandlers from "./createExampleHandlers.js";

describe("createExampleHandlers", () => {
  it("answers the REST endpoint and the GraphQL one, under every scenario", () => {
    expect(createExampleHandlers().map(({ info }) => info.header)).toEqual([
      "GET */api/:scenario/machines",
      "POST */graphql/:scenario",
    ]);
  });
});
