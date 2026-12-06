import { ADMONITION_KINDS } from "../admonitions/constants.js";
import type { ContentRule, ElementProperties } from "./types.js";

/** A heading id: a slug with the `user-content-` prefix. */
const HEADING_ID = /^user-content-/;

/**
 * Every property `readMarkdown` puts on an HTML element, sanitised or not,
 * with the values it gives them, by tag name. An element not listed carries
 * none. Read from the reader's output over every CommonMark example, the
 * corpus and the fixtures:
 *
 * - links: `href`, `title`; on a footnote reference, its `user-content-fnref-`
 *   id, `dataFootnoteRef` and `ariaDescribedBy`; on a back reference,
 *   `dataFootnoteBackref`, its `ariaLabel` and its class;
 * - images: `src`, `alt`, `title`;
 * - headings: their `user-content-` id; the footnotes heading, its fixed id
 *   and `sr-only` class;
 * - code: a `language-…` class;
 * - task lists: the checkbox (`type="checkbox"`, `checked`, `disabled`) and
 *   the classes of the list and its items;
 * - footnotes: the section's `dataFootnotes` and class, each note's
 *   `user-content-fn-` id;
 * - an ordered list's `start`, a table cell's `align`, and an admonition's
 *   `dataAdmonition`.
 *
 * The sanitising schema allows exactly these, and `guardTree` draws nothing
 * else on an HTML element, whether a tree was read sanitised or not, so a
 * stored tree can carry no property the reader could not have produced.
 */
export const ELEMENT_PROPERTIES: ElementProperties = {
  a: {
    href: "url",
    title: true,
    id: [/^user-content-fnref-/],
    dataFootnoteRef: [true],
    ariaDescribedBy: ["footnote-label"],
    dataFootnoteBackref: [""],
    ariaLabel: true,
    className: ["data-footnote-backref"],
  },
  blockquote: { dataAdmonition: ADMONITION_KINDS },
  code: { className: [/^language-./] },
  h1: { id: [HEADING_ID] },
  h2: { id: [HEADING_ID, "footnote-label"], className: ["sr-only"] },
  h3: { id: [HEADING_ID] },
  h4: { id: [HEADING_ID] },
  h5: { id: [HEADING_ID] },
  h6: { id: [HEADING_ID] },
  img: { src: "url", alt: true, title: true },
  input: { type: ["checkbox"], checked: [true, false], disabled: [true] },
  li: { id: [/^user-content-fn-/], className: ["task-list-item"] },
  ol: { start: true, className: ["contains-task-list"] },
  section: { dataFootnotes: [true], className: ["footnotes"] },
  td: { align: ["left", "center", "right"] },
  th: { align: ["left", "center", "right"] },
  ul: { className: ["contains-task-list"] },
};

/** The phrasing elements the reader produces, inside a line of text. */
const PHRASING: readonly string[] = [
  "a",
  "br",
  "code",
  "del",
  "em",
  "img",
  "input",
  "strong",
  "sup",
];

/** The block elements the reader produces. */
const FLOW: readonly string[] = [
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "ul",
];

/** Blocks and lines of text, with text. */
const FLOW_CONTENT: ContentRule = {
  elements: [...FLOW, ...PHRASING],
  text: true,
  whitespace: true,
};

/** A line of text. */
const PHRASING_CONTENT: ContentRule = {
  elements: PHRASING,
  text: true,
  whitespace: true,
};

/**
 * What the reader puts directly inside each element, and at the top of a
 * tree (`root`), from its output over every CommonMark example, the corpus
 * and the fixtures. Any other placement makes a browser move the markup
 * (a paragraph in a paragraph, a link in a link, a row outside a table),
 * and a framework then throws away the server's HTML. An element that is
 * not listed holds nothing; a void element holds nothing in any case.
 *
 * A tag, and an element a drawer's components map adds, may sit wherever
 * text may; what it holds is checked against the same entry as itself, as
 * if it were not there, since only its component knows what it draws.
 */
export const ELEMENT_CONTENT: { readonly [context: string]: ContentRule } = {
  root: FLOW_CONTENT,
  blockquote: FLOW_CONTENT,
  li: FLOW_CONTENT,
  section: FLOW_CONTENT,
  p: PHRASING_CONTENT,
  h1: PHRASING_CONTENT,
  h2: PHRASING_CONTENT,
  h3: PHRASING_CONTENT,
  h4: PHRASING_CONTENT,
  h5: PHRASING_CONTENT,
  h6: PHRASING_CONTENT,
  em: PHRASING_CONTENT,
  strong: PHRASING_CONTENT,
  del: PHRASING_CONTENT,
  sup: PHRASING_CONTENT,
  td: PHRASING_CONTENT,
  th: PHRASING_CONTENT,
  a: PHRASING_CONTENT,
  code: { elements: [], text: true, whitespace: true },
  pre: { elements: ["code"], text: false, whitespace: false },
  ol: { elements: ["li"], text: false, whitespace: true },
  ul: { elements: ["li"], text: false, whitespace: true },
  table: { elements: ["thead", "tbody"], text: false, whitespace: true },
  thead: { elements: ["tr"], text: false, whitespace: true },
  tbody: { elements: ["tr"], text: false, whitespace: true },
  tr: { elements: ["td", "th"], text: false, whitespace: true },
};

/**
 * The HTML element whose placement and content rules a tag of each kind
 * follows (`TagKinds`): a block tag a quote's, an inline tag emphasis's, an
 * interactive tag a link's.
 */
export const TAG_KIND_ELEMENTS: { readonly [kind: string]: string } = {
  block: "blockquote",
  inline: "em",
  interactive: "a",
};

/**
 * The elements that may not sit anywhere inside an element, at any depth,
 * through any other element or tag: no link and no control inside a link.
 * A browser ends a link where another starts, so a link below a link,
 * even through emphasis, is drawn beside it and a framework throws away
 * the server's HTML. Every other placement HTML restricts through an
 * ancestor (a block inside a paragraph, a heading inside a heading, a list
 * item outside a list, a table part outside its table) is already one
 * `ELEMENT_CONTENT` refuses directly, since only phrasing elements may
 * hold phrasing elements.
 */
export const ELEMENT_EXCLUSIONS: {
  readonly [tagName: string]: readonly string[];
} = {
  a: ["a", "input"],
};
