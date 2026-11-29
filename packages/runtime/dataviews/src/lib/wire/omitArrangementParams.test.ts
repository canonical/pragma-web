import { describe, expect, it } from "vitest";
import omitArrangementParams from "./omitArrangementParams.js";

describe("omitArrangementParams", () => {
  it("drops every table's order and hidden columns, keeping the rest in place", () => {
    const omitted = omitArrangementParams(
      new URLSearchParams([
        ["view", "v1"],
        ["table.t.order", "a"],
        ["tab", "x"],
        ["table.a%2Eb.hidden", "b"],
        ["table.t.width.a", "8"],
        ["status", "failed"],
      ]),
    );
    expect([...omitted]).toEqual([
      ["view", "v1"],
      ["tab", "x"],
      ["table.t.width.a", "8"],
      ["status", "failed"],
    ]);
  });
});
