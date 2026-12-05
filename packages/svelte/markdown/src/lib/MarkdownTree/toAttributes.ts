import type { Element } from "hast";
import { DASHED_PROPERTY, HTML_ATTRIBUTE_NAMES } from "./constants.js";

/** An element's attributes, ready to spread onto an element in Svelte. */
export type MarkdownAttributes = Record<string, string | boolean>;

/**
 * Spell a hast property name as Svelte expects it: `className` as `class`,
 * `htmlFor` as `for`, `dataFootnoteRef` as `data-footnote-ref` and
 * `ariaDescribedBy` as `aria-describedby`. Any other name is kept as the tree
 * spells it, so a tag's attributes reach its component as the text wrote
 * them (`iconSet`), and an element's are written in lower case by the
 * server and read without regard to case by the browser.
 */
function toAttributeName(name: string): string {
  if (Object.hasOwn(HTML_ATTRIBUTE_NAMES, name)) {
    return HTML_ATTRIBUTE_NAMES[name] as string;
  }
  if (!DASHED_PROPERTY.test(name)) {
    return name;
  }
  const rest = name.slice(4);
  return name.startsWith("aria")
    ? `aria-${rest.toLowerCase()}`
    : `data${rest.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

/**
 * Turn the properties of an element of a guarded tree into the attributes or
 * props it is drawn with: names spelled for Svelte, lists joined with spaces,
 * numbers written as text, and absent values left out. Which properties may
 * be drawn is decided before, by `guardTree`; this only spells them.
 *
 * Numbers are written as text so that Svelte sets every value but a boolean
 * as an attribute, never through a DOM property.
 */
export default function toAttributes(element: Element): MarkdownAttributes {
  const attributes: MarkdownAttributes = {};
  for (const [name, value] of Object.entries(element.properties)) {
    if (value === null || value === undefined || Number.isNaN(value)) {
      continue;
    }
    attributes[toAttributeName(name)] =
      typeof value === "boolean"
        ? value
        : Array.isArray(value)
          ? value.join(" ")
          : String(value);
  }
  return attributes;
}
