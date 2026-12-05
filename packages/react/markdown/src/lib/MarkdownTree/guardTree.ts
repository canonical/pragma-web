import type { ElementContent, Properties, Root } from "hast";
import type { MarkdownComponents } from "../types.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import {
  EVENT_HANDLER_PROPERTY,
  KNOWN_ELEMENTS,
  REFUSED_PROPERTIES,
} from "./constants.js";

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

/** Keep the properties that are plain values and not instructions. */
function guardProperties(tagName: string, properties: unknown): Properties {
  const result: Properties = {};
  if (isRecord(properties)) {
    for (const [name, value] of Object.entries(properties)) {
      if (
        !EVENT_HANDLER_PROPERTY.test(name) &&
        !REFUSED_PROPERTIES.has(name) &&
        isPropertyValue(value)
      ) {
        result[name] = value;
      }
    }
  }
  return sanitizeUrlProperties(tagName, result);
}

/** Guard a list of children, dropping the ones that are refused. */
function guardChildren(
  children: unknown,
  components: MarkdownComponents,
): ElementContent[] {
  if (!Array.isArray(children)) {
    return [];
  }
  return children.flatMap((child) => guardNode(child, components) ?? []);
}

/**
 * Guard one node: a text node or an element that is allowed, rebuilt from
 * plain values, or `undefined` when it is refused.
 */
function guardNode(
  node: unknown,
  components: MarkdownComponents,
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
    !(KNOWN_ELEMENTS.has(tagName) || Object.hasOwn(components, tagName))
  ) {
    return undefined;
  }
  return {
    type: "element",
    tagName,
    properties: guardProperties(tagName, node.properties),
    children: guardChildren(node.children, components),
    ...(isRecord(node.position) && { position: node.position }),
  } as ElementContent;
}

/**
 * Rebuild an untrusted HTML syntax tree from what is safe to draw, leaving
 * the input unchanged.
 *
 * Kept: text, and elements that are in `KNOWN_ELEMENTS` or have an entry in
 * the components map. Refused, with everything inside them: any other
 * element, and any other kind of node (raw HTML, comments, MDX nodes).
 * Refused on the elements that are kept: event-handler properties, the
 * properties in `REFUSED_PROPERTIES`, and values that are not plain strings,
 * numbers, booleans or lists of them. URL attributes are passed through
 * `sanitizeUrl`. Anything that is not a root yields an empty root.
 */
export default function guardTree(
  tree: unknown,
  components: MarkdownComponents,
): Root {
  return {
    type: "root",
    children:
      isRecord(tree) && tree.type === "root"
        ? guardChildren(tree.children, components)
        : [],
  };
}
