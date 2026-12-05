import type { Element, Root } from "hast";
import { toString as getText } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { describe, expect, it, vi } from "vitest";
import {
  admonitionDocument,
  duplicateHeadingsDocument,
  footnoteDocument,
  gfmDocument,
  hostileDocument,
  proseDocument,
} from "../../../testing/fixtures.js";
import readMarkdown from "./readMarkdown.js";

/** The elements of a tree with a given tag, in document order. */
function elements(tree: Root, tagName: string): Element[] {
  const found: Element[] = [];
  visit(tree, "element", (element: Element) => {
    if (element.tagName === tagName) {
      found.push(element);
    }
  });
  return found;
}

describe("readMarkdown", () => {
  it("reads GitHub-flavoured Markdown into an HTML syntax tree", () => {
    const { tree, errors } = readMarkdown(gfmDocument);

    expect(errors).toEqual([]);
    expect(tree.type).toBe("root");
    expect(elements(tree, "td")).toHaveLength(2);
    expect(
      elements(tree, "input").map((input) => input.properties.checked),
    ).toEqual([true, false]);
    expect(getText(elements(tree, "del")[0] as Element)).toBe("Struck");
    expect(elements(tree, "code")[1]?.properties.className).toEqual([
      "language-js",
    ]);
  });

  it("marks admonitions and gives headings their rendered ids", () => {
    const quotes = elements(
      readMarkdown(admonitionDocument).tree,
      "blockquote",
    );
    expect(quotes.map((quote) => quote.properties.dataAdmonition)).toEqual([
      "note",
      "tip",
      "important",
      "warning",
      "caution",
      undefined,
    ]);

    const headings = elements(
      readMarkdown(duplicateHeadingsDocument).tree,
      "h1",
    ).concat(elements(readMarkdown(duplicateHeadingsDocument).tree, "h2"));
    expect(headings.map((heading) => heading.properties.id)).toEqual([
      "user-content-hello-world",
      "user-content-hello-world-1",
      "footnote-label",
    ]);
  });

  it("links footnote references to their notes", () => {
    const { tree } = readMarkdown(footnoteDocument);
    const ids = new Set(elements(tree, "li").map((item) => item.properties.id));

    for (const link of elements(tree, "a")) {
      const href = String(link.properties.href);
      if (href.startsWith("#user-content-fn-")) {
        expect(ids).toContain(href.slice(1));
      }
    }
  });

  it("removes raw HTML and unsafe links when sanitising", () => {
    const { tree } = readMarkdown(hostileDocument);

    expect(elements(tree, "script")).toEqual([]);
    expect(elements(tree, "img")).toEqual([]);
    expect(getText(tree)).not.toContain("<script>");
    expect(elements(tree, "a")[0]?.properties.href).toBeUndefined();
  });

  it("keeps raw HTML as text and empties unsafe links when not sanitising", () => {
    const { tree } = readMarkdown(hostileDocument, { sanitize: false });

    expect(elements(tree, "script")).toEqual([]);
    expect(getText(tree)).toContain("<script>alert(1)</script>");
    expect(elements(tree, "a")[0]?.properties.href).toBe("");
  });

  it("keeps safe links and code meta", () => {
    const { tree } = readMarkdown(proseDocument);

    expect(elements(tree, "a").map((link) => link.properties.href)).toEqual([
      "./page#part",
      "https://example.com",
      "mailto:someone@example.com",
    ]);
    expect(elements(tree, "img")[0]?.properties.src).toBe(
      "https://example.com/a.png",
    );
  });

  it.each([
    ["GitHub-flavoured Markdown", gfmDocument],
    ["admonitions", admonitionDocument],
    ["footnotes", footnoteDocument],
    ["prose", proseDocument],
  ])("returns plain data for %s", (_name, source) => {
    for (const sanitize of [true, false]) {
      const { tree } = readMarkdown(source, { sanitize });
      expect(JSON.parse(JSON.stringify(tree))).toEqual(tree);
    }
  });

  it("does not load React", async () => {
    vi.resetModules();
    vi.doMock("react", () => {
      throw new Error("readMarkdown loaded react");
    });
    vi.doMock("react/jsx-runtime", () => {
      throw new Error("readMarkdown loaded react/jsx-runtime");
    });
    try {
      const module = await import("./readMarkdown.js");
      expect(module.default("# Hi").tree.type).toBe("root");
    } finally {
      vi.doUnmock("react");
      vi.doUnmock("react/jsx-runtime");
      vi.resetModules();
    }
  });
});
