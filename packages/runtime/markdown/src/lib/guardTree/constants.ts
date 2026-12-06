/**
 * The HTML elements a drawer draws without an entry in its components
 * map: the elements GitHub's allow-list accepts in rendered Markdown, which
 * include every element GitHub-flavoured Markdown and admonitions produce.
 *
 * Any other element, `script`, `style`, `iframe`, `form` and the rest, is
 * drawn only when the components map has an entry for its tag.
 */
export const KNOWN_ELEMENTS: ReadonlySet<string> = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "dd",
  "del",
  "details",
  "div",
  "dl",
  "dt",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "img",
  "input",
  "ins",
  "kbd",
  "li",
  "ol",
  "p",
  "picture",
  "pre",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "section",
  "source",
  "span",
  "strike",
  "strong",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "tt",
  "ul",
  "var",
]);

/**
 * The known elements that hold no content. Their children are dropped, since
 * a renderer may refuse to draw a void element with children at all.
 */
export const VOID_ELEMENTS: ReadonlySet<string> = new Set([
  "br",
  "hr",
  "img",
  "input",
  "source",
]);

/**
 * The properties an element must keep to be drawn at all, with their
 * values: the reader draws an `input` only as a task item's checkbox, which
 * no reader can tick. Any other input (a text box, a button, a checkbox a
 * reader can tick, which React warns about on every render) is dropped.
 */
export const REQUIRED_PROPERTIES: {
  readonly [tagName: string]: { readonly [property: string]: unknown };
} = {
  input: { type: "checkbox", disabled: true },
};
