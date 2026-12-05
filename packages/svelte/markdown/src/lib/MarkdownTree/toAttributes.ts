import type { Element, Properties } from "hast";
import type { MarkdownElementAttributes } from "../types.js";

/** A property as text, or `undefined` when absent; lists joined with spaces. */
function text(value: Properties[string]): string | undefined {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return undefined;
  }
  return Array.isArray(value) ? value.join(" ") : String(value);
}

/** A property as text, keeping `true` and `false` for a boolean attribute. */
function flag(value: Properties[string]): string | boolean | undefined {
  return typeof value === "boolean" ? value : text(value);
}

/**
 * The attributes an HTML element of a guarded tree is drawn with, each picked
 * by name: the attributes Markdown produces (ids, classes, links, images,
 * table-cell alignment, task-list checkboxes, list starts, footnote and
 * admonition markers). Any other property is not drawn. Which values may be
 * drawn is decided before, by `guardTree`; this only picks and spells them.
 */
export function toElementAttributes(
  element: Element,
): MarkdownElementAttributes {
  const { properties: p } = element;
  return {
    id: text(p.id),
    class: text(p.className),
    href: text(p.href),
    title: text(p.title),
    src: text(p.src),
    alt: text(p.alt),
    align: text(p.align),
    type: text(p.type),
    checked: flag(p.checked) as boolean | undefined,
    disabled: flag(p.disabled) as boolean | undefined,
    start: typeof p.start === "number" ? p.start : undefined,
    "data-footnote-ref": flag(p.dataFootnoteRef),
    "data-footnote-backref": flag(p.dataFootnoteBackref),
    "data-footnotes": flag(p.dataFootnotes),
    "data-admonition": text(p.dataAdmonition),
    "aria-describedby": text(p.ariaDescribedBy),
    "aria-label": text(p.ariaLabel),
  };
}

/**
 * The props a tag's component receives: the tag's attributes exactly as the
 * text wrote them, each a string or `true`, as `guardTree` keeps them. They
 * reach the component as individual props.
 */
export function toTagProps(
  element: Element,
): Readonly<Record<string, string | boolean>> {
  const props: Record<string, string | boolean> = {};
  for (const [name, value] of Object.entries(element.properties)) {
    if (typeof value === "string" || typeof value === "boolean") {
      props[name] = value;
    }
  }
  return props;
}
