import { urlAttributes } from "html-url-attributes";

/**
 * Matches a property name in its canonical hast spelling: lower camel case,
 * as `href`, `className` or `dataFootnoteRef`. A name spelled any other way
 * (`HREF`, `Href`, `formaction`) is not one the reader produces.
 */
export const CANONICAL_PROPERTY = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Matches an attribute name a tag may carry: lower camel case (`href`,
 * `iconSet`), or `data-` and `aria-` names in lower case with hyphens.
 */
export const CANONICAL_TAG_ATTRIBUTE =
  /^(?:[a-z][a-zA-Z0-9]*|(?:data|aria)(?:-[a-z0-9]+)+)$/;

/**
 * Names never passed on, compared in lower case: `style`, which Markdown
 * never generates and the sanitiser removes, and those React treats as
 * instructions rather than attributes.
 */
export const REFUSED_NAMES: ReadonlySet<string> = new Set([
  "children",
  "dangerouslysetinnerhtml",
  "key",
  "ref",
  "style",
]);

/**
 * Names every object inherits, compared exactly: the own properties of
 * `Object.prototype` (`hasOwnProperty`, `toString`, `valueOf`, `__proto__`,
 * …), and `constructor` and `prototype`. A prop of that name hides the
 * inherited member from code that calls it on the props object, and React's
 * client calls `props.hasOwnProperty`: one such attribute on an element
 * makes the whole render throw.
 */
export const PROTOTYPE_NAMES: ReadonlySet<string> = new Set([
  ...Object.getOwnPropertyNames(Object.prototype),
  "__proto__",
  "constructor",
  "prototype",
]);

/** Matches an event-handler name, such as `onClick`, in any case. */
export const EVENT_HANDLER = /^on/i;

/**
 * Names that put an element in the page's global namespaces, compared in
 * lower case: an element's `id` or `name` can shadow a global variable or a
 * `document` property of the same name.
 */
export const NAMING_NAMES: ReadonlySet<string> = new Set(["id", "name"]);

/**
 * Matches a value that cannot shadow a global: one with a hyphen, which is
 * never an identifier. Every id Markdown generates has one
 * (`user-content-…`, `footnote-label`).
 */
export const NAMESPACED_VALUE = /-/;

/**
 * The attributes HTML defines as URLs on some element, in lower case:
 * `href`, `src`, `cite`, `action`, `formaction`, `poster` and the rest.
 */
export const URL_ATTRIBUTE_NAMES: ReadonlySet<string> = new Set(
  Object.keys(urlAttributes).map((name) => name.toLowerCase()),
);

/**
 * Matches a name that may hold a URL whatever element carries it, since a
 * component can pass any prop to any element: one that contains `href`,
 * `src` or `action`, in any case.
 */
export const URL_LIKE_NAME = /href|src|action/i;
