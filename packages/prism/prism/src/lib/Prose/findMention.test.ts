import { describe, expect, it } from "vitest";
import type { Mention } from "../Prism/index.js";
import findMention from "./findMention.js";

const node = {} as Mention["node"];
const mentions: readonly Mention[] = [
  { uri: "https://ds.canonical.com/Button", curie: "ds:Button", node },
  { uri: "https://example.com/libellé", curie: "ex:libellé", node },
  { uri: "https://example.com/terms#a/b?c", curie: "ex:a/b?c", node },
];

describe("findMention", () => {
  it("finds a thing by its IRI or its compact name", () => {
    expect(findMention(mentions, "ds:Button")).toBe(mentions[0]);
    expect(findMention(mentions, "https://ds.canonical.com/Button")).toBe(
      mentions[0],
    );
  });

  it("finds a thing whose name arrives percent-encoded", () => {
    expect(findMention(mentions, "https://example.com/libell%C3%A9")).toBe(
      mentions[1],
    );
    expect(findMention(mentions, "ex:libell%C3%A9")).toBe(mentions[1]);
    expect(
      findMention(mentions, "https%3A%2F%2Fexample.com%2Fterms%23a%2Fb%3Fc"),
    ).toBe(mentions[2]);
  });

  it("finds nothing for any other target, broken escapes included", () => {
    expect(findMention(mentions, "ds:Link")).toBeUndefined();
    expect(
      findMention(mentions, "https://example.com/%E0%A4%A"),
    ).toBeUndefined();
  });
});
