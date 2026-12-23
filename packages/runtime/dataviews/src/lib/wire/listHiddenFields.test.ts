import { describe, expect, it } from "vitest";
import listHiddenFields from "./listHiddenFields.js";

describe("listHiddenFields", () => {
  it("lists each parameter in order, repeated ones under their own key", () => {
    expect(listHiddenFields("/m?q=a&s=1&s=1&s=2#top", ["q"])).toEqual([
      { key: "s=1", name: "s", value: "1" },
      { key: "s=1#1", name: "s", value: "1" },
      { key: "s=2", name: "s", value: "2" },
    ]);
  });

  it("lists none without an address", () => {
    expect(listHiddenFields(null, [])).toEqual([]);
  });
});
