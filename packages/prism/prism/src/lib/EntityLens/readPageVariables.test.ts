import { describe, expect, it } from "vitest";
import { PAGE_SIZE } from "./constants.js";
import readPageVariables from "./readPageVariables.js";

describe("readPageVariables", () => {
  it("asks for the first page", () => {
    expect(
      readPageVariables("ex:Note", { after: undefined, before: undefined }),
    ).toEqual({ class: "ex:Note", first: PAGE_SIZE, after: null });
  });

  it("asks for the page after a cursor", () => {
    expect(
      readPageVariables("ex:Note", { after: "100", before: undefined }),
    ).toEqual({ class: "ex:Note", first: PAGE_SIZE, after: "100" });
  });

  it("asks for the page before a cursor", () => {
    expect(
      readPageVariables("ex:Note", { after: undefined, before: "101" }),
    ).toEqual({ class: "ex:Note", last: PAGE_SIZE, before: "101" });
  });
});
