/**
 * Matches a tag name a text may use: one that starts with a capital letter,
 * as a component's name does in JSX and MDX. A lower-case name would be an
 * HTML element, which a text may never write.
 */
export const TAG_NAME = /^[A-Z]/;

/**
 * Properties a tag may never carry, whatever their value: `style`, which the
 * sanitiser removes from every element, and the ones React treats as
 * instructions rather than attributes. Event handlers (`on*`) are refused by
 * name as well.
 */
export const REFUSED_TAG_ATTRIBUTES: ReadonlySet<string> = new Set([
  "children",
  "dangerouslySetInnerHTML",
  "key",
  "ref",
  "style",
]);

/** Matches the name of an event-handler attribute, such as `onClick`. */
export const EVENT_HANDLER_ATTRIBUTE = /^on/i;

/**
 * Whitespace a paragraph may hold around its tags and still lose its `<p>`,
 * as HTML collapses it.
 */
export const COLLAPSIBLE_WHITESPACE = /^[\t\n\f\r ]*$/;

/** Whitespace dropped from a paragraph that loses its `<p>`. */
export const DROPPED_WHITESPACE = /^[\t\r\n ]+$/;
