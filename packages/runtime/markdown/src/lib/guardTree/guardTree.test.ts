import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import guardTree from "./guardTree.js";

/** A tree holding one paragraph with the given children. */
function paragraph(...children: unknown[]): Root {
  return {
    type: "root",
    children: [{ type: "element", tagName: "p", properties: {}, children }],
  } as Root;
}

/** The children of the paragraph of a guarded tree. */
function guardedChildren(tree: unknown, tagNames?: Iterable<string>): unknown {
  const root = guardTree(tree, tagNames === undefined ? {} : { tagNames });
  return (root.children[0] as { children: unknown }).children;
}

describe("guardTree", () => {
  it("keeps an honest tree as it is, positions included", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "a",
          properties: { href: "https://example.com", className: ["x"] },
          children: [{ type: "text", value: "link" }],
          position: {
            start: { line: 1, column: 1 },
            end: { line: 1, column: 5 },
          },
        },
      ],
    };

    expect(guardTree(tree)).toEqual(tree);
  });

  it("refuses a script element and an unknown tag, with what they hold", () => {
    expect(
      guardedChildren(
        paragraph(
          { type: "text", value: "a" },
          { type: "element", tagName: "script", properties: {}, children: [] },
          {
            type: "element",
            tagName: "my-widget",
            properties: {},
            children: [{ type: "text", value: "x" }],
          },
        ),
      ),
    ).toEqual([{ type: "text", value: "a" }]);
  });

  it("keeps a tag that is named in tagNames", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "mark",
          properties: {},
          children: [],
        }),
        ["mark"],
      ),
    ).toEqual([
      { type: "element", tagName: "mark", properties: {}, children: [] },
    ]);
  });

  it("refuses event handlers, instructions and values that are not plain", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "span",
          properties: {
            onClick: "alert(1)",
            onerror: "alert(1)",
            dangerouslySetInnerHTML: { __html: "<img onerror=alert(1)>" },
            children: "smuggled",
            key: "k",
            ref: "r",
            style: { color: "red" },
            title: ["x", { y: 1 }],
            className: ["a", "b"],
            hidden: true,
            tabIndex: 0,
            dataX: null,
          },
          children: [],
        }),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "span",
        properties: {
          className: ["a", "b"],
          hidden: true,
          tabIndex: 0,
          dataX: null,
        },
        children: [],
      },
    ]);
  });

  it("keeps a named tag's string and bare attributes only", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "Link",
          properties: {
            href: "javascript:alert(1)",
            title: "t",
            open: true,
            hidden: false,
            size: 2,
            style: "color:red",
            onClick: "x",
          },
          children: [],
        }),
        ["Link"],
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "Link",
        properties: { href: "", title: "t", open: true },
        children: [],
      },
    ]);
  });

  it("refuses a tag that is not named, with what it holds", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "Callout",
          properties: {},
          children: [{ type: "text", value: "x" }],
        }),
      ),
    ).toEqual([]);
  });

  it("empties an unsafe link", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "a",
          properties: { href: "javascript:alert(1)" },
          children: [],
        }),
      ),
    ).toEqual([
      { type: "element", tagName: "a", properties: { href: "" }, children: [] },
    ]);
  });

  it("refuses raw HTML, comments, MDX nodes and values that are not nodes", () => {
    expect(
      guardedChildren(
        paragraph(
          { type: "raw", value: "<script>alert(1)</script>" },
          { type: "comment", value: "x" },
          { type: "mdxTextExpression", value: "alert(1)" },
          { type: "mdxJsxTextElement", name: "script", attributes: [] },
          { type: "text", value: 5 },
          { type: "element", tagName: "span", properties: "id=x" },
          null,
          "text",
          { type: "text", value: "kept" },
        ),
      ),
    ).toEqual([
      { type: "element", tagName: "span", properties: {}, children: [] },
      { type: "text", value: "kept" },
    ]);
  });

  it("yields an empty root for a value that is not a tree", () => {
    const empty = { type: "root", children: [] };

    expect(guardTree(null)).toEqual(empty);
    expect(guardTree({ type: "element", tagName: "p", children: [] })).toEqual(
      empty,
    );
    expect(guardTree({ type: "root", children: "x" })).toEqual(empty);
  });

  it("leaves the tree it is given unchanged", () => {
    const tree = paragraph({
      type: "element",
      tagName: "a",
      properties: { href: "javascript:alert(1)", onClick: "x" },
      children: [],
    });
    const copy = structuredClone(tree);

    guardTree(tree);

    expect(tree).toEqual(copy);
  });
});
