import type { ElementContent } from "hast";
import type { Component } from "svelte";
import type { MarkdownComponents } from "../types.js";
import { TABLE_SECTIONS, WHITESPACE } from "./constants.js";
import toAttributes, { type MarkdownAttributes } from "./toAttributes.js";

/** How one node of a guarded tree is drawn. */
export type DrawnNode =
  | { readonly kind: "text"; readonly value: string }
  | {
      readonly kind: "component";
      readonly component: Component<Record<string, unknown>>;
      readonly attributes: MarkdownAttributes;
      readonly children: readonly ElementContent[];
    }
  | {
      readonly kind: "element";
      readonly tagName: string;
      readonly attributes: MarkdownAttributes;
      readonly children: readonly ElementContent[];
    };

/**
 * The children of an element that are drawn: all of them, except
 * whitespace-only text directly inside a table section, which HTML would move
 * out of the table.
 */
function toDrawnChildren(
  tagName: string,
  children: readonly ElementContent[],
): readonly ElementContent[] {
  return TABLE_SECTIONS.has(tagName)
    ? children.filter(
        (child) => !(child.type === "text" && WHITESPACE.test(child.value)),
      )
    : children;
}

/**
 * Decide how each node of a guarded tree is drawn: text as text, and an
 * element through the entry of the components map for its tag, as a
 * component, as the tag the entry names, or as itself. Any other kind of node
 * draws nothing; `guardTree` has removed them already.
 */
export default function toDrawnNodes(
  nodes: readonly ElementContent[],
  components: MarkdownComponents,
): DrawnNode[] {
  return nodes.flatMap((node): DrawnNode[] => {
    if (node.type === "text") {
      return [{ kind: "text", value: node.value }];
    }
    /* v8 ignore start -- `guardTree` leaves only text and elements */
    if (node.type !== "element") {
      return [];
    }
    /* v8 ignore stop */
    const entry: unknown = Object.hasOwn(components, node.tagName)
      ? (components as Record<string, unknown>)[node.tagName]
      : undefined;
    const attributes = toAttributes(node);
    const children = toDrawnChildren(node.tagName, node.children);
    if (typeof entry === "function") {
      return [
        {
          kind: "component",
          component: entry as Component<Record<string, unknown>>,
          attributes,
          children,
        },
      ];
    }
    return [
      {
        kind: "element",
        tagName: typeof entry === "string" ? entry : node.tagName,
        attributes,
        children,
      },
    ];
  });
}
