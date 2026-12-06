import { type MarkdownTreeData, readMarkdown } from "@canonical/markdown-core";
import { guardTree } from "@canonical/markdown-core/draw";
import type { Root } from "hast";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  admonitionDocument,
  duplicateHeadingsDocument,
  footnoteDocument,
  gfmDocument,
  hardBreakAdmonitionDocument,
  hostileDocument,
  proseDocument,
} from "../../../testing/fixtures.js";
import { defaultComponents } from "../elements/index.js";
import { Markdown } from "../Markdown/index.js";
import type {
  MarkdownComponents,
  MarkdownElementProps,
  MarkdownTagProps,
} from "../types.js";
import MarkdownTree from "./MarkdownTree.js";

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

/** Draw a tree to static markup with the default components. */
function draw(tree: unknown, components?: MarkdownComponents): string {
  return renderToStaticMarkup(
    <MarkdownTree
      tree={tree as MarkdownTreeData}
      {...(components && { components })}
    />,
  );
}

describe("MarkdownTree", () => {
  describe.each([true, false])("sanitize: %s", (sanitize) => {
    it.each(documents)(
      "draws %s the same after a JSON round trip",
      (_name, source) => {
        const { tree } = readMarkdown(source, { sanitize });
        const markup = draw(tree);

        expect(markup).not.toBe("");
        expect(draw(JSON.parse(JSON.stringify(tree)))).toBe(markup);
        expect(
          renderToStaticMarkup(
            <Markdown source={source} sanitize={sanitize} />,
          ),
        ).toBe(markup);
      },
    );
  });

  describe.each([true, false])("sanitize: %s", (sanitize) => {
    it.each(documents)(
      "refuses nothing readMarkdown produces for %s",
      (_name, source) => {
        const { tree } = readMarkdown(source, { sanitize });

        expect(
          guardTree(tree, { tagNames: Object.keys(defaultComponents) }),
        ).toEqual(tree);
      },
    );
  });

  it("draws through the components map it is given", () => {
    function Probe({
      node: _node,
      children,
    }: MarkdownElementProps<"em">): ReactElement {
      return <i className="probe">{children}</i>;
    }

    expect(draw(readMarkdown("*hi*").tree, { em: Probe })).toBe(
      '<p><i class="probe">hi</i></p>',
    );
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
    ];
    const components = {
      Callout: ({ children }: MarkdownTagProps) => <aside>{children}</aside>,
      // Spreads every prop: the pattern NOT to follow, kept so the guard is
      // proven against a component that trusts whatever it is given.
      Link: ({ node: _node, ...props }: MarkdownTagProps) => (
        <a {...(props as object)} />
      ),
    };

    it.each(tampered)("draws nothing that runs from %s", (_name, node) => {
      const markup = draw(paragraph(node), components);

      expect(markup).not.toMatch(
        /<(script|iframe|button|marquee|Marquee|style)\b|\son[a-z]+=|javascript:|position:fixed|onerror|id="(location|config)"|name="x"/i,
      );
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
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "my-widget",
            properties: {},
            children: [],
          }),
        ),
      ).toBe("<p></p>");
    });

    it("draws nothing for a tree past its limits, and says which", () => {
      const { tree } = readMarkdown("> > > a", { limits: { maxDepth: 8 } });
      const met: string[] = [];

      expect(
        renderToStaticMarkup(
          <MarkdownTree
            tree={tree}
            limits={{ maxDepth: 1 }}
            onLimit={(limit) => met.push(limit)}
          />,
        ),
      ).toBe("");
      expect(met).toEqual(["maxDepth"]);
      expect(renderToStaticMarkup(<MarkdownTree tree={tree} />)).toContain("a");
    });

    it("keeps the ids of the id prefix it is given only", () => {
      const { tree } = readMarkdown("# A", { idPrefix: "doc-" });

      expect(
        renderToStaticMarkup(<MarkdownTree tree={tree} idPrefix="doc-" />),
      ).toBe('<h1 id="doc-user-content-a">A</h1>');
      expect(renderToStaticMarkup(<MarkdownTree tree={tree} />)).toBe(
        "<h1>A</h1>",
      );
    });

    it("refuses a tag whose entry in the map has no component", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "Callout",
            properties: {},
            children: [{ type: "text", value: "x" }],
          }),
          { Callout: undefined, mark: undefined } as MarkdownComponents,
        ),
      ).toBe("<p></p>");
      expect(
        renderToStaticMarkup(
          <Markdown
            source="<Callout>x</Callout> y"
            components={{ Callout: undefined }}
          />,
        ),
      ).toBe("<p>x y</p>");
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
        ),
      ).toBe("<p><mark>x</mark></p>");
    });

    it("refuses event-handler attributes", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "a",
            properties: {
              onClick: "alert(1)",
              onerror: "alert(1)",
              title: "t",
            },
            children: [],
          }),
        ),
      ).toBe('<p><a title="t"></a></p>');
    });

    it("removes a javascript: href, keeping the link's text", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "a",
            properties: { href: "javascript:alert(1)" },
            children: [{ type: "text", value: "x" }],
          }),
        ),
      ).toBe("<p><a>x</a></p>");
    });

    it("refuses properties React would treat as instructions", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "em",
            properties: {
              dangerouslySetInnerHTML: {
                __html: "<img src=x onerror=alert(1)>",
              },
              style: { color: "red" },
              children: "smuggled",
            },
            children: [],
          }),
        ),
      ).toBe("<p><em></em></p>");
    });

    it("draws on an element only what the reader produces", () => {
      expect(
        draw(
          paragraph(
            {
              type: "element",
              tagName: "input",
              properties: {
                type: "checkbox",
                checked: true,
                disabled: true,
                form: "login",
                formAction: "https://evil.example/steal",
              },
              children: [],
            },
            {
              type: "element",
              tagName: "em",
              properties: {
                hidden: true,
                tabIndex: 0,
                className: ["a", "b"],
                contentEditable: "true",
              },
              children: [{ type: "text", value: 5 }],
            },
          ),
        ),
      ).toBe('<p><input type="checkbox" disabled="" checked=""/><em></em></p>');
    });

    it("passes a tag's class and for the way React spells them", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "Note",
            properties: { class: "c", for: "f" },
            children: [],
          }),
          {
            Note: ({ className, htmlFor }: MarkdownTagProps) => (
              <span className={String(className)} title={String(htmlFor)} />
            ),
          },
        ),
      ).toBe('<p><span class="c" title="f"></span></p>');
    });

    it("refuses a property named after an Object member", () => {
      expect(
        draw(
          paragraph({
            type: "element",
            tagName: "em",
            properties: { constructor: "x", valueOf: "y" },
            children: [],
          }),
        ),
      ).toBe("<p><em></em></p>");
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
      const module = await import("./MarkdownTree.js");
      expect(typeof module.default).toBe("function");
    } finally {
      for (const parser of parsers) {
        vi.doUnmock(parser);
      }
      vi.resetModules();
    }
  });
});
