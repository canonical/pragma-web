import type { MarkdownContent } from "@canonical/markdown-core";
import { filterDrawnChildren, isTagName } from "@canonical/markdown-core/draw";
import type { Component } from "svelte";
import type {
  MarkdownComponents,
  MarkdownElementAttributes,
} from "../types.js";
import { toElementAttributes, toTagProps } from "./toAttributes.js";

/** How one node of a guarded tree is drawn. */
export type DrawnNode =
  | { readonly kind: "text"; readonly value: string }
  | {
      /** A tag, drawn by its component with its attributes as props. */
      readonly kind: "tag";
      readonly component: Component<Record<string, unknown>>;
      readonly props: Readonly<Record<string, string | number | boolean>>;
      readonly children: readonly MarkdownContent[];
    }
  | {
      /** An HTML element, drawn by the component that overrides it. */
      readonly kind: "override";
      readonly component: Component<Record<string, unknown>>;
      readonly attributes: MarkdownElementAttributes;
      readonly children: readonly MarkdownContent[];
    }
  | {
      /** An HTML element, drawn as itself or as the tag its entry names. */
      readonly kind: "element";
      readonly tagName: string;
      readonly attributes: MarkdownElementAttributes;
      readonly children: readonly MarkdownContent[];
    };

/**
 * Decide how each node of a guarded tree is drawn: text as text, a tag by its
 * component, with its attributes as props, and an HTML element by the
 * component that overrides it, as the tag its entry names, or as itself, with
 * the properties its tag may carry.
 */
export default function toDrawnNodes(
  nodes: readonly MarkdownContent[],
  components: MarkdownComponents,
): DrawnNode[] {
  return nodes.map((node): DrawnNode => {
    if (node.type === "text") {
      return { kind: "text", value: node.value };
    }
    const entry: unknown = Object.hasOwn(components, node.tagName)
      ? (components as Record<string, unknown>)[node.tagName]
      : undefined;
    const children = filterDrawnChildren(node.tagName, node.children);
    if (typeof entry === "function") {
      const component = entry as Component<Record<string, unknown>>;
      return isTagName(node.tagName)
        ? { kind: "tag", component, props: toTagProps(node), children }
        : {
            kind: "override",
            component,
            attributes: toElementAttributes(node),
            children,
          };
    }
    return {
      kind: "element",
      tagName: typeof entry === "string" ? entry : node.tagName,
      attributes: toElementAttributes(node),
      children,
    };
  });
}
