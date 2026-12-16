import { describe, expect, it } from "vitest";
import entityListSearch from "./entityListSearch.js";

const validate = (value: unknown) =>
  entityListSearch["~standard"].validate(value);

describe("entityListSearch", () => {
  it("reads the page after a cursor", () => {
    expect(validate({ after: "100" })).toEqual({
      value: { after: "100", before: undefined },
    });
  });

  it("reads the page before a cursor", () => {
    expect(validate({ before: "101" })).toEqual({
      value: { after: undefined, before: "101" },
    });
  });

  it("prefers after when both are given", () => {
    expect(validate({ after: "100", before: "5" })).toEqual({
      value: { after: "100", before: undefined },
    });
  });

  it.each([
    ["nothing", undefined],
    ["empty cursors", { after: "", before: "" }],
    ["cursors that are not text", { after: ["1"], before: 3 }],
  ])("drops %s rather than rejecting", (_case, value) => {
    expect(validate(value)).toEqual({
      value: { after: undefined, before: undefined },
    });
  });
});
