import { tests as specExamples } from "commonmark-spec";
import type { Root } from "hast";
import { defaultSchema, type Schema } from "hast-util-sanitize";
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
  remarkAdmonitions,
} from "../../lib/admonitions/index.js";
import { HEADING_ID_PREFIX } from "../../lib/presets/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import { sanitizeUrlProperties } from "../../lib/urls/index.js";
import {
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "../corpus.js";
import * as fixtures from "../fixtures.js";

/**
 * The schema the package was first built on: GitHub's default allow-list,
 * with admonition kinds on blockquotes and no id prefix. The reader's own
 * schema allows only what the reader produces, so reading the same texts
 * with either must give the same tree.
 */
const ORIGINAL_SCHEMA: Schema = {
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

/**
 * The reference: the unified pipeline the package was first built on, with
 * remark-gfm and the unified processor, followed by the same finishing step
 * `readMarkdown` applies (raw HTML as text, unsafe URLs emptied, no
 * positions).
 */
function readWithUnified(source: string, sanitize: boolean): Root {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkAdmonitions)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(sanitize ? [[rehypeSanitize, ORIGINAL_SCHEMA]] : [])
    .use(rehypeSlug, { prefix: HEADING_ID_PREFIX });
  const tree = processor.runSync(processor.parse(source)) as Root;
  visit(tree, (node, index, parent) => {
    delete node.position;
    if (node.type === "raw" && parent && index !== undefined) {
      parent.children[index] = { type: "text", value: node.value };
      return;
    }
    if (node.type === "element") {
      node.properties = sanitizeUrlProperties(node.properties);
    }
  });
  return tree;
}

const documents: readonly (readonly [string, string])[] = [
  ...specExamples.map(
    (example) =>
      [
        `CommonMark ${example.number}`,
        example.markdown.replace(/→/g, "\t"),
      ] as const,
  ),
  ...[...featureDocuments, ...proseDocuments, ...hostileDocuments].map(
    (document) => [document.id, document.source] as const,
  ),
  ...Object.entries(fixtures).flatMap(([name, value]: [string, unknown]) =>
    typeof value === "string" ? [[name, value] as const] : [],
  ),
];

describe("readMarkdown against the unified pipeline", () => {
  it("covers every CommonMark example", () => {
    expect(specExamples).toHaveLength(652);
  });

  it.each(documents)("reads %s to the same tree", (_name, source) => {
    for (const sanitize of [true, false]) {
      expect(readMarkdown(source, { sanitize }).tree).toEqual(
        readWithUnified(source, sanitize),
      );
    }
  });
});
