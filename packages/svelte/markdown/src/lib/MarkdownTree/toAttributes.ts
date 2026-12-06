import type {
  MarkdownElement,
  MarkdownPropertyValue,
} from "@canonical/markdown-core";
import {
  ELEMENT_PROPERTIES,
  toAttributeName,
} from "@canonical/markdown-core/draw";
import type { MarkdownElementAttributes } from "../types.js";

/** A property's value as drawn: lists joined with spaces. */
function toValue(
  value: MarkdownPropertyValue,
): string | number | boolean | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  return Array.isArray(value) ? value.join(" ") : value;
}

/**
 * The attributes an HTML element of a guarded tree is drawn with: each
 * property `ELEMENT_PROPERTIES` lists for its tag, under the attribute name
 * `toAttributeName` gives it. No other property of the tree is drawn; the
 * drawer then sets each of these attributes by name.
 */
export function toElementAttributes({
  tagName,
  properties,
}: MarkdownElement): MarkdownElementAttributes {
  const attributes: Record<string, string | number | boolean | undefined> = {};
  const allowed = Object.hasOwn(ELEMENT_PROPERTIES, tagName)
    ? (ELEMENT_PROPERTIES[tagName] as object)
    : {};
  for (const name of Object.keys(allowed)) {
    if (Object.hasOwn(properties, name)) {
      attributes[toAttributeName(name)] = toValue(
        properties[name] as MarkdownPropertyValue,
      );
    }
  }
  return attributes as MarkdownElementAttributes;
}

/**
 * The props a tag's component receives: each attribute the guard kept, under
 * the name `toAttributeName` gives it (the name the text wrote, or its HTML
 * spelling for `class`, `data-…` and `aria-…`). They reach the component as
 * individual props.
 */
export function toTagProps({
  properties,
}: MarkdownElement): Readonly<Record<string, string | number | boolean>> {
  const props: Record<string, string | number | boolean> = {};
  for (const [name, value] of Object.entries(properties)) {
    const drawn = toValue(value);
    if (drawn !== undefined) {
      props[toAttributeName(name)] = drawn;
    }
  }
  return props;
}
