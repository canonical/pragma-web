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
import {
  ADMONITION_KINDS,
  ADMONITION_MARKER,
} from "../../lib/admonitions/index.js";
import { HEADING_ID_PREFIX } from "../../lib/headings/index.js";
import { sanitizeUrlProperties } from "../../lib/urls/index.js";

/* v8 ignore start -- the default schema lists a quote's attributes */
const QUOTE_ATTRIBUTES = defaultSchema.attributes?.blockquote ?? [];
/* v8 ignore stop */

/**
 * GitHub's default allow-list, with admonition kinds on blockquotes and no
 * id prefix: the schema the package was first built on.
 */
const REFERENCE_SCHEMA: Schema = {
  ...defaultSchema,
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    blockquote: [...QUOTE_ATTRIBUTES, ["dataAdmonition", ...ADMONITION_KINDS]],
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
export function readWithUnified(source: string, sanitize: boolean): Root {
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
