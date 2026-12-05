/**
 * The HTML elements `MarkdownTree` draws without an entry in its components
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
 * Properties `MarkdownTree` never passes on, whatever their value: those React
 * treats as instructions rather than attributes. Event handlers (`on*`) are
 * refused by name as well.
 */
export const REFUSED_PROPERTIES: ReadonlySet<string> = new Set([
  "children",
  "dangerouslySetInnerHTML",
  "key",
  "ref",
]);

/** Matches the name of an event-handler property, such as `onClick`. */
export const EVENT_HANDLER_PROPERTY = /^on/i;
