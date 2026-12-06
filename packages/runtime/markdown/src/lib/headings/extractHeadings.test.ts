import { describe, expect, it } from "vitest";
import { duplicateHeadingsDocument } from "../../testing/fixtures.js";
import readMarkdown from "../readMarkdown/readMarkdown.js";
import extractHeadings from "./extractHeadings.js";

/** The headings of a text read with the given options. */
function headingsOf(
  source: string,
  options?: Parameters<typeof readMarkdown>[1],
) {
  return extractHeadings(readMarkdown(source, options).tree, {
    tagNames: options?.tags ?? [],
  });
}

describe("extractHeadings", () => {
  it("lists each heading's depth, id and text in document order", () => {
    expect(headingsOf("# One\n\n### Three\n\n###### Six")).toEqual([
      { depth: 1, id: "user-content-one", text: "One" },
      { depth: 3, id: "user-content-three", text: "Three" },
      { depth: 6, id: "user-content-six", text: "Six" },
    ]);
  });

  it("flattens inline markup, suffixes duplicates and skips the footnote label", () => {
    expect(headingsOf(duplicateHeadingsDocument)).toEqual([
      { depth: 1, id: "user-content-hello-world", text: "Hello world" },
      { depth: 2, id: "user-content-hello-world-1", text: "Hello world" },
    ]);
  });

  it("skips headings written in raw HTML, which are not rendered", () => {
    expect(headingsOf("<h2>Raw</h2>\n\n## Real", { sanitize: false })).toEqual([
      { depth: 2, id: "user-content-real", text: "Real" },
    ]);
  });

  it("returns no headings for an empty document", () => {
    expect(headingsOf("")).toEqual([]);
  });

  it("lists the headings of the text as it was read, with its options", () => {
    expect(headingsOf(`# A\n\n${"a".repeat(65_536)}`)).toEqual([]);
    expect(
      headingsOf(`# A\n\n${"a".repeat(65_536)}`, {
        limits: { maxLength: 70_000 },
      }),
    ).toEqual([{ depth: 1, id: "user-content-a", text: "A" }]);
    expect(
      headingsOf("<Callout>\n\n# In a tag\n\n</Callout>", {
        tags: ["Callout"],
      }),
    ).toEqual([{ depth: 1, id: "user-content-in-a-tag", text: "In a tag" }]);
  });

  it("lists headings nested in quotes, lists and footnotes, by their ids", () => {
    expect(
      headingsOf("> # Quoted\n\n- ## Listed\n\nx[^1]\n\n[^1]: ### Noted"),
    ).toEqual([
      { depth: 1, id: "user-content-quoted", text: "Quoted" },
      { depth: 2, id: "user-content-listed", text: "Listed" },
      { depth: 3, id: "user-content-noted", text: "Noted" },
    ]);
  });

  it("lists a stored tree's headings, without the ones that carry no id", () => {
    expect(
      extractHeadings({
        type: "root",
        children: [
          {
            type: "element",
            tagName: "h2",
            properties: {},
            children: [{ type: "text", value: "No id" }],
          },
          {
            type: "element",
            tagName: "h3",
            properties: { id: "user-content-x" },
            children: [{ type: "text", value: "X" }],
          },
        ],
      }),
    ).toEqual([{ depth: 3, id: "user-content-x", text: "X" }]);
  });

  it("guards the tree first, so it lists only what a drawer draws", () => {
    const cycle = {
      type: "element",
      tagName: "p",
      properties: {},
      children: [] as unknown[],
    };
    cycle.children.push(cycle);

    expect(
      extractHeadings(structuredClone({ type: "root", children: [cycle] })),
    ).toEqual([]);
    expect(extractHeadings(null)).toEqual([]);
    expect(extractHeadings("x")).toEqual([]);
    expect(
      extractHeadings({
        type: "root",
        children: [
          {
            type: "element",
            tagName: "h1",
            properties: { id: "location" },
            children: [{ type: "text", value: "L" }],
          },
        ],
      }),
    ).toEqual([]);
    expect(
      extractHeadings(readMarkdown("# A", { idPrefix: "doc-" }).tree, {
        idPrefix: "doc-",
      }),
    ).toEqual([{ depth: 1, id: "doc-user-content-a", text: "A" }]);
  });
});
