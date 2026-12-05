import type { ElementContent, Properties, Root } from "hast";
import { sanitize as sanitizeTree } from "hast-util-sanitize";
import {
  CANONICAL_PROPERTY,
  findTagAttributeProblem,
  isRefusedName,
  isShadowingName,
} from "../attributes/index.js";
import { MAX_TREE_DEPTH } from "../limits/constants.js";
import createTagSchema from "../schema/createTagSchema.js";
import isTagName from "../tags/isTagName.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import { KNOWN_ELEMENTS, VOID_ELEMENTS } from "./constants.js";
import type { GuardTreeOptions } from "./types.js";

type UnknownRecord = { readonly [key: string]: unknown };

/** Tell whether a value is a non-null object, so its fields can be read. */
function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

/** Tell whether a value is one a hast property may hold. */
function isPropertyValue(value: unknown): value is Properties[string] {
  if (Array.isArray(value)) {
    return value.every(
      (item) => typeof item === "string" || typeof item === "number",
    );
  }
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

/** Tell whether a property may be kept on an element of this tag. */
function isAllowedProperty(
  tagName: string,
  name: string,
  value: unknown,
): value is Properties[string] {
  if (isTagName(tagName)) {
    return (
      (typeof value === "string" || value === true) &&
      findTagAttributeProblem(name, value) === undefined
    );
  }
  return (
    CANONICAL_PROPERTY.test(name) &&
    !isRefusedName(name) &&
    isPropertyValue(value) &&
    !isShadowingName(name, value)
  );
}

/**
 * Keep the properties that are plain values and not instructions: on a tag,
 * only quoted strings and bare attributes, as a text can write them.
 */
function guardProperties(tagName: string, properties: unknown): Properties {
  const result: Properties = {};
  if (isRecord(properties)) {
    for (const [name, value] of Object.entries(properties)) {
      if (isAllowedProperty(tagName, name, value)) {
        result[name] = value;
      }
    }
  }
  return sanitizeUrlProperties(result);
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
  };
}

/**
 * Rebuild an untrusted HTML syntax tree from what is safe to draw, leaving
 * the input unchanged. Every drawer applies it before drawing a tree, so
 * drawers for different frameworks agree on what is drawn, and a tree read
 * back from storage can be drawn as it is.
 *
 * Kept: text, and elements that are in `KNOWN_ELEMENTS` or named in
 * `tagNames`; a tag (a name that starts with a capital letter) with no entry
 * there is refused, so a drawer never draws it as a bare element. Refused,
 * with everything inside them: any other element, any other kind of node
 * (raw HTML, comments, MDX nodes), and anything deeper than `maxDepth`. A
 * void element (`img`, `br`, …) keeps no children.
 *
 * On an HTML element, kept: only properties spelled canonically (lower camel
 * case, as the reader produces them) that are not refused (`isRefusedName`:
 * event handlers, `style`, `children`, `dangerouslySetInnerHTML`, `key`,
 * `ref`, in any case), whose values are plain strings, numbers, booleans or
 * lists of them, and, for an `id` or `name`, that contain a hyphen, so they
 * cannot shadow a page global (every id Markdown generates has one). On a
 * tag, kept: only attributes `findTagAttributeProblem` accepts, with a
 * string or `true` value. Every attribute that may hold a URL
 * (`isUrlAttribute`), in any case, is passed through `sanitizeUrl`.
 * Positions are dropped. Anything that is not a root yields an empty root.
 *
 * Then, unless `sanitize` is `false`, the tree is sanitised with the schema
 * `readMarkdown` uses, letting each named tag through with its attributes,
 * so a stored tree can hold nothing a freshly read one could not.
 *
 * `import { guardTree } from "@canonical/markdown-core/draw";`
 */
export default function guardTree(
  tree: unknown,
  {
    tagNames = [],
    sanitize = true,
    maxDepth = MAX_TREE_DEPTH,
  }: GuardTreeOptions = {},
): Root {
  const drawable = new Set(tagNames);
  const guarded: Root = {
    type: "root",
    children:
      isRecord(tree) && tree.type === "root"
        ? guardChildren(tree.children, {
            tagNames: drawable,
            depthLeft: maxDepth,
          })
        : [],
  };
  if (!sanitize) {
    return guarded;
  }
  const tags = new Set([...drawable].filter(isTagName));
  return sanitizeTree(guarded, createTagSchema(guarded, tags)) as Root;
}
