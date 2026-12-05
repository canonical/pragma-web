import type { Element, ElementContent, Root } from "hast";
import { createElement, Fragment, type ReactNode } from "react";
import type { MarkdownComponents } from "../types.js";
import {
  REACT_PROPERTY_NAMES,
  TABLE_CELLS,
  TABLE_SECTIONS,
  WHITESPACE,
} from "./constants.js";

type Props = Record<string, unknown>;

/** Spell a hast property name the way React expects it. */
function toReactName(name: string): string {
  if (/^data[A-Z]/.test(name)) {
    return `data${name.slice(4).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  }
  if (/^aria[A-Z]/.test(name)) {
    return `aria-${name.slice(4).toLowerCase()}`;
  }
  return Object.hasOwn(REACT_PROPERTY_NAMES, name)
    ? (REACT_PROPERTY_NAMES[name] as string)
    : name;
}

/**
 * Turn an element's properties into React props: names spelled for React,
 * lists joined with spaces, absent values left out, and a table cell's
 * `align` drawn as a `text-align` style.
 */
function toReactProps(element: Element): Props {
  const props: Props = {};
  for (const [name, value] of Object.entries(element.properties)) {
    if (value === null || value === undefined || Number.isNaN(value)) {
      continue;
    }
    props[toReactName(name)] = Array.isArray(value) ? value.join(" ") : value;
  }
  if (TABLE_CELLS.has(element.tagName) && typeof props.align === "string") {
    props.style = { textAlign: props.align };
    delete props.align;
  }
  return props;
}

/** Draw a list of hast nodes as React children, keyed by position. */
function toReactChildren(
  children: readonly ElementContent[],
  parent: string,
  components: MarkdownComponents,
): ReactNode[] {
  const drawn = TABLE_SECTIONS.has(parent)
    ? children.filter(
        (child) => !(child.type === "text" && WHITESPACE.test(child.value)),
      )
    : children;
  return drawn.map((child, index) => toReactNode(child, components, index));
}

/**
 * Draw a guarded hast node as React: text as a string, an element as the
 * component the map names for its tag (receiving `node`), or as itself, and
 * a root as a fragment. Any other kind of node draws nothing; `guardTree`
 * has removed them already.
 *
 * It replaces a general hast-to-JSX converter with the few rules a guarded
 * Markdown tree needs, which keeps the attribute table of every HTML element
 * out of the drawing bundle.
 */
export default function toReactNode(
  node: Root | ElementContent,
  components: MarkdownComponents,
  key?: number,
): ReactNode {
  if (node.type === "text") {
    return node.value;
  }
  if (node.type === "root") {
    return createElement(
      Fragment,
      null,
      ...toReactChildren(node.children as ElementContent[], "", components),
    );
  }
  /* v8 ignore start -- `guardTree` leaves only text and elements below the
     root */
  if (node.type !== "element") {
    return null;
  }
  /* v8 ignore stop */
  const entry = Object.hasOwn(components, node.tagName)
    ? (components as Record<string, unknown>)[node.tagName]
    : undefined;
  const type = (entry ?? node.tagName) as Parameters<typeof createElement>[0];
  const props = toReactProps(node);
  if (typeof type !== "string") {
    props.node = node;
  }
  const children = toReactChildren(node.children, node.tagName, components);
  return createElement(
    type,
    { ...props, key },
    ...(children.length > 0 ? [children] : []),
  );
}
