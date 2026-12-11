import { readFileSync } from "node:fs";
import { type MarkdownRoot, readMarkdown } from "@canonical/markdown-core";
import {
  ELEMENT_PROPERTIES,
  type GuardLimit,
  guardTree,
  toAttributeName,
} from "@canonical/markdown-core/draw";
import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";
import { corpusComponents, Probe } from "../../testing/corpus/index.js";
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
function paragraph(...children: unknown[]): MarkdownRoot {
  return {
    type: "root",
    children: [{ type: "element", tagName: "p", properties: {}, children }],
  } as MarkdownRoot;
}

/** The number of elements and text nodes in a tree. */
function countNodes(node: { type: string; children?: unknown[] }): number {
  return (
    (node.type === "element" || node.type === "text" ? 1 : 0) +
    (node.children ?? []).reduce<number>(
      (count, child) => count + countNodes(child as { type: string }),
      0,
    )
  );
}

/** Draw a tree with limits on the server, without hydration comments. */
function draw2(
  tree: unknown,
  limits: { maxDepth?: number },
  onLimit: (limit: GuardLimit) => void,
): string {
  return normalizeMarkup(
    render(MarkdownTree, {
      props: { tree: tree as MarkdownRoot, limits, onLimit },
    }).body,
  );
}

/** Draw a tree on the server, in the standard spelling of its markup. */
function draw(tree: unknown, components?: MarkdownComponents): string {
  return normalizeMarkup(
    render(MarkdownTree, {
      props: { tree: tree as MarkdownRoot, ...(components && { components }) },
    }).body,
  );
}

describe("MarkdownTree", () => {
  describe.each([true, false])("read with sanitize: %s", (sanitize) => {
    it.each(documents)(
      "draws %s the same after a JSON round trip, and as Markdown does",
      (_name, source) => {
        const { tree } = readMarkdown(source, { sanitize });
        const markup = draw(tree);

        expect(markup).not.toBe("");
        expect(draw(JSON.parse(JSON.stringify(tree)))).toBe(markup);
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

  it("sets by name every attribute the core lists, and no other", () => {
    const listed = new Set(
      Object.values(ELEMENT_PROPERTIES).flatMap((properties) =>
        Object.keys(properties).map(toAttributeName),
      ),
    );
    const source = readFileSync(
      new URL("./MarkdownNodes.svelte", import.meta.url),
      "utf8",
    );
    const drawn = new Set(
      [...source.matchAll(/ ([a-z-]+)=\{a(?:\.|\[")/g)].map(([, name]) => name),
    );

    expect([...drawn].sort()).toEqual([...listed].sort());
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

  it("draws an element as the tag the map names, with its own attributes", () => {
    expect(draw(readMarkdown("# Hi").tree, { h1: "h3" })).toBe(
      '<h3 id="user-content-hi">Hi</h3>',
    );
  });

  it("draws admonitions as announcements, code blocks and tables as the design system's", () => {
    const markup = draw(readMarkdown(gfmDocument + admonitionDocument).tree);

    expect(markup).toContain('<table class="ds markdown-table">');
    expect(markup).toContain('<th align="right">Count</th>');
    expect(markup).toContain('<pre class="ds markdown-code-block p code">');
    expect(markup).toContain('<div class="ds announcement warning">');
    expect(markup).toContain('<span class="heading">Warning</span>');
    expect(markup).toContain(
      "<blockquote>\n<p>Just a quote.</p>\n</blockquote>",
    );
  });

  it("passes idPrefix and linkSchemes to the reader and the guard", () => {
    const source = "# Hi\n\nUse a [Button](ds:Button).";
    const options = { idPrefix: "doc-", linkSchemes: ["ds"] } as const;
    const markup = normalizeMarkup(
      render(Markdown, { props: { source, ...options } }).body,
    );

    expect(markup).toContain('<h1 id="doc-user-content-hi">Hi</h1>');
    expect(markup).toContain('<a href="ds:Button">Button</a>');
    const { tree } = readMarkdown(source, options);
    expect(
      normalizeMarkup(
        render(MarkdownTree, { props: { tree, ...options } }).body,
      ),
    ).toBe(markup);
    expect(draw(tree)).toContain("<a>Button</a>");
  });

  it("draws nothing for a tree past its limits, and says which", () => {
    const deep = readMarkdown("> > > > > > > > a").tree;
    const met: string[] = [];
    const markup = draw2(deep, { maxDepth: 2 }, (limit) => met.push(limit));

    expect(markup).toBe("");
    expect(met).toEqual(["maxDepth"]);
    expect(draw2(deep, {}, (limit) => met.push(limit))).not.toBe("");
  });

  it("draws nothing for a tree holding a node twice, and says so", () => {
    const shared = { type: "text", value: "x" };
    const met: string[] = [];

    expect(
      draw2(paragraph(shared, shared), {}, (limit) => met.push(limit)),
    ).toBe("");
    expect(met).toEqual(["sharedNode"]);
  });

  it("draws a text past its limits as written", () => {
    expect(
      normalizeMarkup(
        render(Markdown, {
          props: { source: "> > > > a", limits: { maxDepth: 3 } },
        }).body,
      ),
    ).toBe("<p>&gt; &gt; &gt; &gt; a</p>");
  });

  it("reads a declared block tag in a line of text as plain Markdown", () => {
    const props = {
      source: 'Before <Callout title="x">inside</Callout> after.',
      components: corpusComponents,
    };
    const declared = normalizeMarkup(
      render(Markdown, {
        props: { ...props, tagKinds: { Callout: "block" } },
      }).body,
    );

    expect(declared).not.toContain("<aside");
    expect(normalizeMarkup(render(Markdown, { props }).body)).toContain(
      "<aside",
    );
  });

  it("refuses a dangerous link scheme", () => {
    expect(
      () =>
        render(Markdown, {
          props: { source: "x", linkSchemes: ["javascript"] },
        }).body,
    ).toThrow(TypeError);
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

  it("draws nothing for a value that is not a tree", () => {
    expect(draw(null)).toBe("");
    expect(draw({ type: "element", tagName: "p", children: [] })).toBe("");
    expect(draw({ type: "root", children: "x" })).toBe("");
  });

  it("draws nothing for a tree nested past the limit, without overflowing the stack", () => {
    const deep = { type: "root", children: [] as unknown[] };
    let parent = deep;
    for (let depth = 0; depth < 10_000; depth += 1) {
      const child = {
        type: "element",
        tagName: "blockquote",
        properties: {},
        children: [],
      };
      parent.children.push(child);
      parent = child;
    }

    expect(draw(deep)).toBe("");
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

  it("does not load a Markdown parser", async () => {
    vi.resetModules();
    vi.doMock("markdown-it", () => {
      throw new Error("MarkdownTree loaded markdown-it");
    });
    try {
      const module = await import("./MarkdownTree.svelte");
      expect(typeof module.default).toBe("function");
    } finally {
      vi.doUnmock("markdown-it");
      vi.resetModules();
    }
  });
});
