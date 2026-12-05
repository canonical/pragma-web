import {
  ELEMENT_PROPERTIES,
  filterDrawnChildren,
  isTagName,
  toAttributeName,
} from "@canonical/markdown-core/draw";
import type { Element, ElementContent, Properties, Root } from "hast";
import { createElement, Fragment, type ReactNode } from "react";
import type { MarkdownComponents } from "../types.js";
import { REACT_PROPERTY_NAMES } from "./constants.js";

type Props = Record<string, unknown>;

/** Spell a hast property name the way React expects it. */
function toReactName(name: string): string {
  const attribute = toAttributeName(name);
  return Object.hasOwn(REACT_PROPERTY_NAMES, attribute)
    ? (REACT_PROPERTY_NAMES[attribute] as string)
    : attribute;
}

/** Set one prop from a property, leaving an absent value out. */
function setProp(props: Props, name: string, value: Properties[string]): void {
  if (value !== null && value !== undefined) {
    props[toReactName(name)] = Array.isArray(value) ? value.join(" ") : value;
  }
}

/**
 * The props of an HTML element: each property `ELEMENT_PROPERTIES` lists for
 * its tag, set one at a time, in the tree's order. No other property of the
 * tree reaches the element, and no style is built.
 */
function toElementProps({ tagName, properties }: Element): Props {
  const props: Props = {};
  const allowed = Object.hasOwn(ELEMENT_PROPERTIES, tagName)
    ? (ELEMENT_PROPERTIES[tagName] as object)
    : {};
  for (const [name, value] of Object.entries(properties)) {
    if (Object.hasOwn(allowed, name)) {
      setProp(props, name, value);
    }
  }
  return props;
}

/**
 * The props of a tag's component: each attribute the guard kept, under its
 * own name. The component decides what each one does.
 */
function toTagProps({ properties }: Element): Props {
  const props: Props = {};
  for (const [name, value] of Object.entries(properties)) {
    setProp(props, name, value);
  }
  return props;
}

/** Draw a list of hast nodes as React children, keyed by position. */
function toReactChildren(
  children: readonly ElementContent[],
  parent: string,
  components: MarkdownComponents,
): ReactNode[] {
  return filterDrawnChildren(parent, children).map((child, index) =>
    toReactNode(child, components, index),
  );
}

/**
 * Draw a guarded hast node as React: text as a string, an element as the
 * component the map names for its tag (receiving `node`), or as itself, and
 * a root as a fragment. Any other kind of node draws nothing; `guardTree`
 * has removed them already.
 *
 * An HTML element receives each property its tag may carry, one at a time;
 * a tag's component receives each attribute the guard kept.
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
  const props = isTagName(node.tagName)
    ? toTagProps(node)
    : toElementProps(node);
  if (typeof type !== "string") {
    props.node = node;
  }
  props.key = key;
  const children = toReactChildren(node.children, node.tagName, components);
  return createElement(type, props, ...(children.length > 0 ? [children] : []));
}
