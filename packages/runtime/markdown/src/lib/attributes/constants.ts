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
 * Names never passed on, compared in lower case. Each one changes what the
 * page around the element does rather than describing the element:
 *
 * - `style`, which can cover the page or load URLs;
 * - `children`, `dangerouslySetInnerHTML`, `key` and `ref`, which React
 *   treats as instructions rather than attributes;
 * - `srcDoc`, a whole document for a frame to run;
 * - `is`, which turns an element into a custom element of the page's;
 * - `form` and the `form…` overrides of a button (`formAction`,
 *   `formEncType`, `formMethod`, `formNoValidate`, `formTarget`), which
 *   submit a form of the host page, to anywhere;
 * - `httpEquiv`, which turns a `<meta>` into a header (a refresh to another
 *   site, a content policy);
 * - `contentEditable`, which lets a reader type into the page;
 * - `innerHTML`, `outerHTML`, `innerText`, `outerText` and `textContent`,
 *   which a drawer that sets DOM properties rather than attributes would
 *   write as the element's content, markup included.
 * - `autoFocus`, which takes the page's focus from wherever the reader is;
 *   `suppressHydrationWarning` and `suppressContentEditableWarning`, which
 *   tell React to hide a difference it would report.
 *
 * It is not a list of every risky attribute: names that hold URLs are
 * checked by value (`isUrlAttribute`), and every tag value by its scheme.
 */
export const REFUSED_NAMES: ReadonlySet<string> = new Set([
  "autofocus",
  "children",
  "contenteditable",
  "dangerouslysetinnerhtml",
  "form",
  "formaction",
  "formenctype",
  "formmethod",
  "formnovalidate",
  "formtarget",
  "httpequiv",
  "innerhtml",
  "innertext",
  "is",
  "key",
  "outerhtml",
  "outertext",
  "ref",
  "srcdoc",
  "style",
  "suppresscontenteditablewarning",
  "suppresshydrationwarning",
  "textcontent",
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
 * `action`, `cite`, `data`, `formaction`, `href`, `itemid`, `manifest`,
 * `ping`, `poster` and `src` (the list `html-url-attributes` publishes),
 * with `background` and `longdesc`. `icon` is left out: it is a URL only on
 * `<menuitem>`, which no browser draws, and a component's `icon` prop names
 * an icon (`icon="mdi:home"`).
 */
export const URL_ATTRIBUTE_NAMES: ReadonlySet<string> = new Set([
  "action",
  "background",
  "cite",
  "data",
  "formaction",
  "href",
  "itemid",
  "longdesc",
  "manifest",
  "ping",
  "poster",
  "src",
]);

/**
 * Matches a name that may hold a URL whatever element carries it, since a
 * component can pass any prop to any element: one that contains `href`,
 * `src`, `action` or `base` (`imageSrc`, `xmlBase`), in any case.
 */
export const URL_LIKE_NAME = /href|src|action|base/i;

/**
 * Matches a name whose value is a list of image candidates, each a URL and
 * an optional descriptor, separated by commas: `srcSet`, `imageSrcSet`.
 */
export const SRCSET_NAME = /srcset$/i;

/**
 * Matches a name whose value is a list of URLs separated by whitespace:
 * `ping`.
 */
export const URL_LIST_NAME = /^ping$/i;
