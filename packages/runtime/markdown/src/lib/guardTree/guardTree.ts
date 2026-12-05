import type { ElementContent, Properties, Root } from "hast";
import { findTagAttributeProblem } from "../attributes/index.js";
import { filterElementProperties } from "../elements/index.js";
import { MAX_TREE_DEPTH } from "../limits/constants.js";
import isTagName from "../tags/isTagName.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import { KNOWN_ELEMENTS, VOID_ELEMENTS } from "./constants.js";
import type { GuardTreeOptions } from "./types.js";

type UnknownRecord = { readonly [key: string]: unknown };

/** Tell whether a value is a non-null object, so its fields can be read. */
function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

/**
 * Keep a tag's attributes that a text could have written and
 * `findTagAttributeProblem` accepts: quoted strings and bare attributes.
 */
function filterTagAttributes(properties: UnknownRecord): Properties {
  const result: Properties = {};
  for (const [name, value] of Object.entries(properties)) {
    if (
      (typeof value === "string" || value === true) &&
      findTagAttributeProblem(name, value) === undefined
    ) {
      result[name] = value;
    }
  }
  return sanitizeUrlProperties(result);
}

/**
 * Keep the properties an element of this tag may carry: on a tag, what a
 * text could have written; on an HTML element, what the reader produces.
 */
function guardProperties(tagName: string, properties: unknown): Properties {
  if (!isRecord(properties)) {
    return {};
  }
  return isTagName(tagName)
    ? filterTagAttributes(properties)
    : filterElementProperties(tagName, properties);
}

/**
 * Keep the one piece of data the reader puts on an element: the meta string
 * of a fenced block's `code` (`title="a.ts"` after ```` ```ts ````), which a
 * drawer's component may read from `node` and never draws as an attribute.
 */
function guardData(
  tagName: string,
  data: unknown,
): { data?: { meta: string } } {
  return tagName === "code" && isRecord(data) && typeof data.meta === "string"
    ? { data: { meta: data.meta } }
    : {};
}

/** What guarding one level of the tree needs to know. */
type GuardState = {
  readonly tagNames: ReadonlySet<string>;
  readonly depthLeft: number;
};

/** Guard a list of children, dropping the ones that are refused. */
function guardChildren(children: unknown, state: GuardState): ElementContent[] {
  if (!Array.isArray(children) || state.depthLeft <= 0) {
    return [];
  }
  const inner = { ...state, depthLeft: state.depthLeft - 1 };
  return children.flatMap((child) => guardNode(child, inner) ?? []);
}

/**
 * Guard one node: a text node or an element that is allowed, rebuilt from
 * plain values, or `undefined` when it is refused.
 */
function guardNode(
  node: unknown,
  state: GuardState,
): ElementContent | undefined {
  if (!isRecord(node)) {
    return undefined;
  }
  if (node.type === "text") {
    return typeof node.value === "string"
      ? { type: "text", value: node.value }
      : undefined;
  }
  const { tagName } = node;
  if (
    node.type !== "element" ||
    typeof tagName !== "string" ||
    !(KNOWN_ELEMENTS.has(tagName) || state.tagNames.has(tagName))
  ) {
    return undefined;
  }
  return {
    type: "element",
    tagName,
    properties: guardProperties(tagName, node.properties),
    children: VOID_ELEMENTS.has(tagName)
      ? []
      : guardChildren(node.children, state),
    ...guardData(tagName, node.data),
  };
}

/**
 * Rebuild an untrusted HTML syntax tree from what is safe to draw, leaving
 * the input unchanged. Every drawer applies it before drawing a tree, so
 * drawers for different frameworks agree on what is drawn, and a tree read
 * back from storage can be drawn as it is. It needs no framework to hold:
 * what it returns is safe to write into a page as it is.
 *
 * Kept: text, and elements that are in `KNOWN_ELEMENTS` or named in
 * `tagNames`; a tag (a name that starts with a capital letter) with no entry
 * there is refused, so a drawer never draws it as a bare element. Refused,
 * with everything inside them: any other element, any other kind of node
 * (raw HTML, comments, MDX nodes), and anything deeper than `maxDepth`. A
 * void element (`img`, `br`, …) keeps no children.
 *
 * On an HTML element, kept: only the properties `ELEMENT_PROPERTIES` lists
 * for its tag, with the values the reader gives them, a URL emptied when its
 * protocol is not safe; an element it does not list keeps none. On a tag,
 * kept: only attributes `findTagAttributeProblem` accepts, with a string or
 * `true` value; the others are dropped. A `code` element keeps its meta
 * string, and any other data and positions are dropped. Anything that is not
 * a root yields an empty root.
 *
 * Every tree `readMarkdown` returns, sanitised or not, comes back unchanged.
 *
 * `import { guardTree } from "@canonical/markdown-core/draw";`
 */
export default function guardTree(
  tree: unknown,
  { tagNames = [], maxDepth = MAX_TREE_DEPTH }: GuardTreeOptions = {},
): Root {
  return {
    type: "root",
    children:
      isRecord(tree) && tree.type === "root"
        ? guardChildren(tree.children, {
            tagNames: new Set(tagNames),
            depthLeft: maxDepth,
          })
        : [],
  };
}
