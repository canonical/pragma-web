import { describe, expect, it } from "vitest";
import factsView from "./factsView.js";
import readViews from "./readViews.js";

describe("readViews", () => {
  it("lists the views in the order they were declared", () => {
    expect(
      readViews("notes", { facts: factsView, "more-2": factsView }).map(
        ([key]) => key,
      ),
    ).toEqual(["facts", "more-2"]);
  });

  it("refuses no views", () => {
    expect(() => readViews("notes", {})).toThrow(
      'The entity lens "notes" has no views.',
    );
  });

  it.each([
    ["an empty key", ""],
    ["an integer-like key, which would move ahead", "2"],
    ["a capital", "Facts"],
    ["a slash", "a/b"],
  ])("refuses %s", (_case, key) => {
    expect(() => readViews("notes", { [key]: factsView })).toThrow(
      `has a view "${key}"`,
    );
  });
});
