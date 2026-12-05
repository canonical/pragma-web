import type { ElementContent, Properties, Root } from "hast";
import isAllowedTagAttribute from "../tags/isAllowedTagAttribute.js";
import isTagName from "../tags/isTagName.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import {
  EVENT_HANDLER_PROPERTY,
  KNOWN_ELEMENTS,
  REFUSED_PROPERTIES,
} from "./constants.js";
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
      isAllowedTagAttribute(name) &&
      (typeof value === "string" || value === true)
    );
  }
  return (
    !EVENT_HANDLER_PROPERTY.test(name) &&
    !REFUSED_PROPERTIES.has(name) &&
    isPropertyValue(value)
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
  return sanitizeUrlProperties(tagName, result);
}

/** Guard a list of children, dropping the ones that are refused. */
function guardChildren(
  children: unknown,
  tagNames: ReadonlySet<string>,
): ElementContent[] {
  if (!Array.isArray(children)) {
    return [];
  }
  return children.flatMap((child) => guardNode(child, tagNames) ?? []);
}

/**
 * Guard one node: a text node or an element that is allowed, rebuilt from
 * plain values, or `undefined` when it is refused.
 */
function guardNode(
  node: unknown,
  tagNames: ReadonlySet<string>,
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
    !(KNOWN_ELEMENTS.has(tagName) || tagNames.has(tagName))
  ) {
    return undefined;
  }
  return {
    type: "element",
    tagName,
    properties: guardProperties(tagName, node.properties),
    children: guardChildren(node.children, tagNames),
    ...(isRecord(node.position) && { position: node.position }),
  } as ElementContent;
}

/**
 * Rebuild an untrusted HTML syntax tree from what is safe to draw, leaving
 * the input unchanged. Every drawer applies it before drawing a tree, so
 * drawers for different frameworks agree on what is drawn.
 *
 * Kept: text, and elements that are in `KNOWN_ELEMENTS` or named in
 * `tagNames`; a tag (a name that starts with a capital letter) with no entry
 * there is refused, so a drawer never draws it as a bare element. Refused, with everything inside them: any other element, and
 * any other kind of node (raw HTML, comments, MDX nodes). Refused on the
 * elements that are kept: event-handler properties, the properties in
 * `REFUSED_PROPERTIES`, and values that are not plain strings, numbers,
 * booleans or lists of them; on a tag, anything `isAllowedTagAttribute`
 * refuses and any value but a string or `true`. URL attributes are passed through `sanitizeUrl`.
 * Anything that is not a root yields an empty root.
 *
 * `import { guardTree } from "@canonical/markdown-core/draw";`
 */
export default function guardTree(
  tree: unknown,
  { tagNames = [] }: GuardTreeOptions = {},
): Root {
  const drawable = new Set(tagNames);
  return {
    type: "root",
    children:
      isRecord(tree) && tree.type === "root"
        ? guardChildren(tree.children, drawable)
        : [],
  };
}
