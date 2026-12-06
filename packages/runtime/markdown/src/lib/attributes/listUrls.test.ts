import { describe, expect, it } from "vitest";
import listUrls from "./listUrls.js";

describe("listUrls", () => {
  it("lists every candidate of a srcSet, in any case", () => {
    expect(listUrls("srcSet", "a.png 1x, b.png 2x,c.png")).toEqual([
      "a.png",
      "b.png",
      "c.png",
    ]);
    expect(listUrls("imagesrcset", " a.png\t480w ")).toEqual(["a.png"]);
  });

  it("lists every URL of a ping", () => {
    expect(listUrls("ping", " https://a.example  https://b.example ")).toEqual([
      "https://a.example",
      "https://b.example",
    ]);
  });

  it("takes any other value as one URL", () => {
    expect(listUrls("href", "a b, c")).toEqual(["a b, c"]);
  });
});
