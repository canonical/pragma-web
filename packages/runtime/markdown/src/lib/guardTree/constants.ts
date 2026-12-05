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
 * Properties a drawer never passes on, whatever their value: `style`, which
 * Markdown never generates and the sanitiser removes, and those React treats
 * as instructions rather than attributes. Event handlers (`on*`) are refused
 * by name as well.
 */
export const REFUSED_PROPERTIES: ReadonlySet<string> = new Set([
  "children",
  "dangerouslySetInnerHTML",
  "key",
  "ref",
  "style",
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

/** Matches the name of an event-handler property, such as `onClick`. */
export const EVENT_HANDLER_PROPERTY = /^on/i;

/**
 * Properties that name an element in the page's global namespaces: an
 * element's `id` or `name` can shadow a global variable or a `document`
 * property of the same name.
 */
export const NAMING_PROPERTIES: ReadonlySet<string> = new Set(["id", "name"]);

/**
 * Matches a name that cannot shadow a global: one with a hyphen, which is
 * never an identifier. Every id Markdown generates has one
 * (`user-content-…`, `footnote-label`).
 */
export const NAMESPACED_VALUE = /-/;
