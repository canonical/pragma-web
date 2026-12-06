import { readFileSync } from "node:fs";
import { tests as specExamples } from "commonmark-spec";
import type { Root } from "hast";
import { defaultSchema, type Schema } from "hast-util-sanitize";
import type { Blockquote, Root as MdastRoot } from "mdast";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";
import {
  ADMONITION_KINDS,
  ADMONITION_MARKER,
} from "../../lib/admonitions/index.js";
import { HEADING_ID_PREFIX } from "../../lib/headings/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import { sanitizeUrlProperties } from "../../lib/urls/index.js";
import {
  featureDocuments,
  hostileDocuments,
  markdownDocuments,
  proseDocuments,
} from "../corpus.js";
import * as fixtures from "../fixtures.js";

/**
 * GitHub's default allow-list, with admonition kinds on blockquotes and no
 * id prefix: the schema the package was first built on.
 */
const REFERENCE_SCHEMA: Schema = {
  ...defaultSchema,
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    blockquote: [
      ...(defaultSchema.attributes?.blockquote ?? []),
      ["dataAdmonition", ...ADMONITION_KINDS],
    ],
  },
};

/** Mark GitHub admonitions on the Markdown syntax tree, as GitHub does. */
function remarkAdmonitions() {
  return (tree: MdastRoot) => {
    visit(tree, "blockquote", (quote: Blockquote) => {
      const paragraph = quote.children[0];
      const text =
        paragraph?.type === "paragraph" ? paragraph.children[0] : undefined;
      const match =
        text?.type === "text" ? ADMONITION_MARKER.exec(text.value) : null;
      if (paragraph?.type !== "paragraph" || text?.type !== "text" || !match) {
        return;
      }
      text.value = text.value.slice(match[0].length);
      if (text.value === "") {
        paragraph.children.shift();
        if (paragraph.children[0]?.type === "break") {
          paragraph.children.shift();
        }
      }
      if (paragraph.children.length === 0) {
        quote.children.shift();
      }
      quote.data = {
        hProperties: { dataAdmonition: String(match[1]).toLowerCase() },
      };
    });
  };
}

/**
 * The reference: the unified pipeline on micromark the package was first
 * built on (remark-parse, remark-gfm, remark-rehype, rehype-sanitize,
 * rehype-slug), followed by the finishing step the reader applies (raw HTML
 * as text, unsafe URLs emptied, no positions). It is a development
 * dependency only.
 */
function readWithUnified(source: string, sanitize: boolean): Root {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkAdmonitions)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(sanitize ? [[rehypeSanitize, REFERENCE_SCHEMA]] : [])
    .use(rehypeSlug, { prefix: HEADING_ID_PREFIX });
  const tree = processor.runSync(processor.parse(source)) as Root;
  visit(tree, (node, index, parent) => {
    delete node.position;
    if (node.type === "raw" && parent && index !== undefined) {
      parent.children[index] = { type: "text", value: node.value };
      return;
    }
    if (node.type === "element") {
      node.properties = sanitizeUrlProperties(
        node.properties,
      ) as typeof node.properties;
    }
  });
  return tree;
}

/**
 * The documents the reader reads differently from the reference, each with
 * why. Every one is shown as text by both, so neither runs anything.
 */
const KNOWN_DIFFERENCES: Readonly<Record<string, string>> = {
  // `<Callout title={(globalThis.__pwned = 1)}>` on a line of its own: the
  // reference reads it as an HTML block and hides it; markdown-it, like the
  // CommonMark reference implementation, reads no valid HTML tag there and
  // shows the line as text.
  H16: "a brace value is not an HTML attribute value",
};

/**
 * GitHub-flavoured Markdown the corpus and the CommonMark examples do not
 * exercise: the GFM specification's autolink examples, and task items,
 * footnotes, tables and admonitions at their edges.
 */
const GFM_DOCUMENTS: readonly (readonly [string, string])[] = [
  ["www autolink", "www.commonmark.org"],
  [
    "www autolink in text",
    "Visit www.commonmark.org/help for more information.",
  ],
  [
    "www autolink trail",
    "Visit www.commonmark.org.\n\nVisit www.commonmark.org/a.b.",
  ],
  [
    "autolink parentheses",
    "www.google.com/search?q=Markup+(business)\n\nwww.google.com/search?q=Markup+(business)))\n\n(www.google.com/search?q=Markup+(business))\n\n(www.google.com/search?q=Markup+(business)",
  ],
  ["autolink inner parentheses", "www.google.com/search?q=(business))+ok"],
  [
    "autolink entity-like trail",
    "www.google.com/search?q=commonmark&hl=en\n\nwww.google.com/search?q=commonmark&hl;",
  ],
  ["autolink before <", "www.commonmark.org/he<lp"],
  [
    "http autolinks",
    "http://commonmark.org\n\n(Visit https://encrypted.google.com/search?q=Markup+(business))",
  ],
  ["e-mail autolink", "foo@bar.baz"],
  [
    "e-mail autolinks with +",
    "hello@mail+xyz.example isn't valid, but hello+xyz@mail.example is.",
  ],
  [
    "e-mail autolink ends",
    "a.b-c_d@a.b\n\na.b-c_d@a.b.\n\na.b-c_d@a.b-\n\na.b-c_d@a.b_",
  ],
  [
    "autolinks after punctuation",
    '"www.example.com" (http://a.example) `x`www.b.example *www.c.example* x@y.example/z',
  ],
  [
    "autolink schemes",
    "mailto:x@y.example xmpp:a@b.example/r https://-a.example http://.b.example javascript:alert(1)@x.example",
  ],
  ["autolinks in a run", "www.a.example,www.b.example;c@d.example.e@f.example"],
  ["autolink in a tag-like run", "<www.a.example> <x@y.example>"],
  ["autolink underscores", "www.a_b.example www.a.b_c www.x_y.z.example"],
  [
    "autolink in a link",
    "[www.example.com](https://a.example) and <https://b.example>",
  ],
  [
    "task items",
    "- [ ] a\n- [x] b\n- [X]  two spaces\n- [ ]\tc\n- [ ]\n  d\n- [ ]\n\n1. [x] ordered\n\n- [x] *em*\n- \\[ ] escaped",
  ],
  ["task item, loose", "- [ ] a\n\n  b\n- [x] c"],
  [
    "footnotes",
    "a[^1] b[^1] c[^Two]\n\n[^1]: one\n\n    more\n\n[^two]: second\n[^unused]: never",
  ],
  [
    "footnotes inside notes",
    "a[^x]\n\n[^x]: see[^y] and [^x]\n[^y]: why\n\n> [^q]: quoted\n\n[^q]",
  ],
  [
    "footnote labels",
    "[^a\\]b] [^ a] [^a b] [^]\n\n[^a\\]b]: escaped\n[^a b]: spaced",
  ],
  ["footnote after a quote", "> a\n[^n]: x\n\nb[^n]\n\n- c\n[^m]: y[^m]"],
  ["footnote with code", "x[^c]\n\n[^c]:\n    code\n\n        indented"],
  ["footnote then link", "[^d](https://example.com) ![^d]\n\n[^d]: dee"],
  [
    "tables",
    "| a | b | c |\n|:--|:-:|--:|\n| 1 | \\| | x |\n| 2 |\n| 3 | 4 | 5 | 6 |\n\n|h|\n|-|",
  ],
  [
    "admonitions",
    "> [!NOTE]\n> a\n\n> [!tip]  \n> b\n\n> [!WARNING]\\\n> c\n\n> [!CAUTION]\n\n> [!NOTE] same line\n\n> [!OTHER]\n> d\n\n> [!IMPORTANT]\n> - list",
  ],
  ["strikethrough", "~~a~~ ~~b *c*~~ ~~~d~~~ ~~e~~~ ~~~~"],
  ["code meta", '```js title="a.js"  \nx\n```\n\n```\\&amp; y\n```'],
  ["html block at the end", "<style\n  a\n\nfoo\n"],
  ["empty link title", '[a](b "") ![c](d "")'],
  ["byte order mark", "\uFEFF# Title"],
];

const documents: readonly (readonly [string, string])[] = [
  ...GFM_DOCUMENTS,
  ...specExamples.map(
    (example) =>
      [
        `CommonMark ${example.number}`,
        example.markdown.replace(/→/g, "\t"),
      ] as const,
  ),
  ...[
    ...featureDocuments,
    ...proseDocuments,
    ...hostileDocuments,
    ...markdownDocuments,
  ].map((document) => [document.id, document.source] as const),
  ...Object.entries(fixtures).flatMap(([name, value]: [string, unknown]) =>
    typeof value === "string" ? [[name, value] as const] : [],
  ),
  [
    "this package's README",
    readFileSync(new URL("../../../README.md", import.meta.url), "utf8"),
  ],
  [
    "the React package's README",
    readFileSync(
      new URL("../../../../../react/markdown/README.md", import.meta.url),
      "utf8",
    ),
  ],
];

describe("readMarkdown against the unified pipeline it replaced", () => {
  it("covers every CommonMark example", () => {
    expect(specExamples).toHaveLength(652);
  });

  it.each(documents.filter(([name]) => !(name in KNOWN_DIFFERENCES)))(
    "reads %s to the same tree",
    (_name, source) => {
      for (const sanitize of [true, false]) {
        expect(readMarkdown(source, { sanitize }).tree).toEqual(
          readWithUnified(source, sanitize),
        );
      }
    },
  );

  it.each(Object.keys(KNOWN_DIFFERENCES))(
    "reads %s differently, as text",
    (name) => {
      const [, source] = documents.find(([id]) => id === name) as [
        string,
        string,
      ];

      expect(readMarkdown(source).tree).not.toEqual(
        readWithUnified(source, true),
      );
    },
  );
});
