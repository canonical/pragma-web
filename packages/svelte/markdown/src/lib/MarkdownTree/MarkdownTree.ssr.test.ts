import { readMarkdown } from "@canonical/markdown-core";
import { guardTree } from "@canonical/markdown-core/draw";
import type { Root } from "hast";
import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";
import { Aside, Probe, SpreadingLink } from "../../testing/corpus/index.js";
import {
  admonitionDocument,
  duplicateHeadingsDocument,
  footnoteDocument,
  gfmDocument,
  hardBreakAdmonitionDocument,
  hostileDocument,
  proseDocument,
} from "../../testing/fixtures.js";
import normalizeMarkup from "../../testing/normalizeMarkup.js";
import { defaultComponents } from "../elements/index.js";
import { Markdown } from "../Markdown/index.js";
import type { MarkdownComponents } from "../types.js";
import MarkdownTree from "./MarkdownTree.svelte";

const documents: readonly (readonly [string, string])[] = [
  ["GitHub-flavoured Markdown", gfmDocument],
  ["admonitions", admonitionDocument],
  ["a hard-break admonition", hardBreakAdmonitionDocument],
  ["duplicate headings", duplicateHeadingsDocument],
  ["footnotes", footnoteDocument],
  ["hostile markup", hostileDocument],
  ["prose and code", proseDocument],
];

/** A tree holding one paragraph with the given children. */
function paragraph(...children: unknown[]): Root {
  return {
    type: "root",
    children: [{ type: "element", tagName: "p", properties: {}, children }],
  } as Root;
}

/** The number of elements and text nodes in a tree. */
function countNodes(tree: Root): number {
  let count = 0;
  const visit = (node: { type: string; children?: unknown[] }) => {
    if (node.type === "element" || node.type === "text") {
      count += 1;
    }
    for (const child of node.children ?? []) {
      visit(child as { type: string });
    }
  };
  visit(tree);
  return count;
}

/** Draw a tree on the server, in the standard spelling of its markup. */
function draw(
  tree: unknown,
  components?: MarkdownComponents,
  sanitize = true,
): string {
  return normalizeMarkup(
    render(MarkdownTree, {
      props: {
        tree: tree as Root,
        sanitize,
        ...(components && { components }),
      },
    }).body,
  );
}

describe("MarkdownTree", () => {
  describe.each([true, false])("sanitize: %s", (sanitize) => {
    it.each(documents)(
      "draws %s the same after a JSON round trip",
      (_name, source) => {
        const { tree } = readMarkdown(source, { sanitize });
        const markup = draw(tree, undefined, sanitize);

        expect(markup).not.toBe("");
        expect(
          draw(JSON.parse(JSON.stringify(tree)), undefined, sanitize),
        ).toBe(markup);
        expect(
          normalizeMarkup(
            render(Markdown, { props: { source, sanitize } }).body,
          ),
        ).toBe(markup);
      },
    );

    it.each(documents)(
      "refuses nothing readMarkdown produces for %s",
      (_name, source) => {
        const { tree } = readMarkdown(source, { sanitize });

        expect(
          countNodes(
            guardTree(tree, { tagNames: Object.keys(defaultComponents) }),
          ),
        ).toBe(countNodes(tree));
      },
    );
  });

  it("renders synchronously, in one server pass", () => {
    const result = render(MarkdownTree, {
      props: { tree: readMarkdown("# Hi").tree },
    });

    expect(normalizeMarkup(result.body)).toBe(
      '<h1 id="user-content-hi">Hi</h1>',
    );
  });

  it("draws through the components map it is given", () => {
    expect(draw(readMarkdown("*hi*").tree, { em: Probe })).toBe(
      '<p><i class="probe">hi</i></p>',
    );
  });

  it("draws an element as the tag the map names for it", () => {
    expect(draw(readMarkdown("# Hi").tree, { h1: "h3" })).toBe(
      '<h3 id="user-content-hi">Hi</h3>',
    );
  });

  it("draws admonitions as announcements and code blocks and tables as the design system's", () => {
    const markup = draw(readMarkdown(gfmDocument + admonitionDocument).tree);

    expect(markup).toContain('<table class="ds markdown-table">');
    expect(markup).toContain('<pre class="ds markdown-code-block p code">');
    expect(markup).toMatch(/<div class="ds announcement warning">/);
    expect(markup).toContain('<span class="heading">Warning</span>');
    expect(markup).toContain(
      "<blockquote>\n<p>Just a quote.</p>\n</blockquote>",
    );
  });

  it("draws a cell's alignment as the align attribute", () => {
    expect(draw(readMarkdown(gfmDocument).tree)).toContain(
      '<th align="right">Count</th>',
    );
  });

  it("does not draw a tag whose entry is undefined", () => {
    expect(
      draw(
        paragraph({
          type: "element",
          tagName: "Callout",
          properties: {},
          children: [{ type: "text", value: "x" }],
        }),
        { Callout: undefined },
      ),
    ).toBe("<p></p>");
  });

  describe("tampered trees", () => {
    /** An element holding one text node. */
    const element = (tagName: string, properties: object, text = "x") => ({
      type: "element",
      tagName,
      properties,
      children: [{ type: "text", value: text }],
    });
    const tampered: readonly (readonly [string, unknown])[] = [
      ["a script element", element("script", {}, "window.__pwned = 1")],
      ["an onClick string", element("button", { onClick: "alert(1)" })],
      ["an onclick on a tag", element("Callout", { title: "t", onclick: "x" })],
      ["a javascript: href", element("a", { href: "javascript:alert(1)" })],
      [
        "a javascript: href on a tag",
        element("Link", { href: "javascript:x" }),
      ],
      ["an unknown capitalised tag", element("Marquee", {})],
      ["an unknown lower-case tag", element("marquee", {})],
      ["an iframe srcdoc", element("iframe", { srcDoc: "<script>x</script>" })],
      ["an img onerror", element("img", { src: "x", onError: "alert(1)" })],
      ["a style attribute", element("div", { style: "position:fixed" })],
      [
        "dangerouslySetInnerHTML",
        element("div", {
          dangerouslySetInnerHTML: { __html: "<img src=x onerror=alert(1)>" },
        }),
      ],
      ["a global-shadowing id", element("a", { id: "location", href: "/x" })],
      ["an upper-case HREF", element("a", { HREF: "javascript:alert(1)" })],
      [
        "an upper-case HREF on a tag",
        element("Link", { HREF: "javascript:x" }),
      ],
      ["a mixed-case Href on a tag", element("Link", { Href: "javascript:x" })],
      [
        "a lower-case formaction",
        element("input", { type: "submit", formaction: "javascript:x" }),
      ],
      ["an upper-case STYLE", element("p", { STYLE: "position:fixed" })],
      ["upper-case ID and NAME", element("p", { ID: "config", NAME: "x" })],
      ["a global-shadowing id on a tag", element("Link", { id: "config" })],
      ["a children string on a tag", element("Link", { children: "x" })],
      ["a $$ prop on a tag", element("Link", { $$slots: "x" })],
    ];
    const components = { Callout: Aside, Link: SpreadingLink };

    it.each(tampered)("draws nothing that runs from %s", (_name, node) => {
      for (const sanitize of [true, false]) {
        const markup = draw(paragraph(node), components, sanitize);

        expect(markup).not.toMatch(
          /<(script|iframe|button|marquee|Marquee|style)\b|\son[a-z]+=|javascript:|position:fixed|onerror|id="(location|config)"|name="x"/i,
        );
      }
    });

    it("refuses a script element", () => {
      expect(
        draw(
          paragraph(
            { type: "text", value: "a" },
            {
              type: "element",
              tagName: "script",
              properties: {},
              children: [{ type: "text", value: "alert(1)" }],
            },
          ),
        ),
      ).toBe("<p>a</p>");
    });

    it("refuses an unknown tag, with what it holds", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "iframe",
            properties: { src: "https://evil.example" },
            children: [{ type: "text", value: "x" }],
          }),
        ),
      ).toBe("<p></p>");
    });

    it("draws a tag that is not an HTML element when the map has it", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "mark",
            properties: {},
            children: [{ type: "text", value: "x" }],
          }),
          { mark: "mark" },
          false,
        ),
      ).toBe("<p><mark>x</mark></p>");
    });

    it("unwraps an element the reading schema does not allow, when sanitising", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "mark",
            properties: {},
            children: [{ type: "text", value: "x" }],
          }),
          { mark: "mark" },
        ),
      ).toBe("<p>x</p>");
    });

    it("empties a javascript: href", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "a",
            properties: { href: "javascript:alert(1)" },
            children: [{ type: "text", value: "x" }],
          }),
        ),
      ).toBe('<p><a href="">x</a></p>');
    });

    it("keeps plain property values, spelled as HTML spells them", () => {
      expect(
        draw(
          paragraph(
            {
              type: "element",
              tagName: "span",
              properties: {
                hidden: true,
                tabIndex: 0,
                className: ["a", "b"],
                dataFootnoteRef: true,
                ariaDescribedBy: "x-y",
                title: ["x", { y: 1 }],
                disabled: null,
              },
              children: [],
            },
            {
              type: "element",
              tagName: "span",
              properties: "id=x",
              children: [{ type: "text", value: 5 }],
            },
          ),
          undefined,
          false,
        ),
      ).toBe(
        '<p><span aria-describedby="x-y" class="a b" data-footnote-ref="true" hidden="" tabindex="0"></span><span></span></p>',
      );
    });

    it("refuses raw HTML, comments and MDX nodes", () => {
      expect(
        draw(
          paragraph(
            { type: "raw", value: "<script>alert(1)</script>" },
            { type: "comment", value: "x" },
            { type: "mdxTextExpression", value: "alert(1)" },
            { type: "mdxJsxTextElement", name: "script", attributes: [] },
            null,
            "<script>alert(1)</script>",
            { type: "text", value: "kept" },
          ),
        ),
      ).toBe("<p>kept</p>");
    });

    it("draws nothing for a value that is not a tree", () => {
      expect(draw(null)).toBe("");
      expect(draw({ type: "element", tagName: "p", children: [] })).toBe("");
      expect(draw({ type: "root", children: "x" })).toBe("");
    });

    it("draws a tree nested past the limit without overflowing the stack", () => {
      const deep: Root = { type: "root", children: [] };
      let parent: { children: unknown[] } = deep;
      for (let depth = 0; depth < 10_000; depth += 1) {
        const child = {
          type: "element",
          tagName: "div",
          properties: {},
          children: [],
        };
        parent.children.push(child);
        parent = child;
      }

      expect(draw(deep).startsWith("<div><div>")).toBe(true);
    });

    it("leaves the tree it is given unchanged", () => {
      const tree = paragraph({
        type: "element",
        tagName: "a",
        properties: { href: "javascript:alert(1)", onClick: "x" },
        children: [],
      });
      const copy = structuredClone(tree);

      draw(tree);

      expect(tree).toEqual(copy);
    });
  });

  it("does not load a Markdown parser", async () => {
    vi.resetModules();
    const parsers = ["remark-parse", "micromark", "mdast-util-from-markdown"];
    for (const parser of parsers) {
      vi.doMock(parser, () => {
        throw new Error(`MarkdownTree loaded ${parser}`);
      });
    }
    try {
      const module = await import("./MarkdownTree.svelte");
      expect(typeof module.default).toBe("function");
    } finally {
      for (const parser of parsers) {
        vi.doUnmock(parser);
      }
      vi.resetModules();
    }
  });
});
