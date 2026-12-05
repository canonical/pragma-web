import type { ElementContent } from "hast";
import type { Component } from "svelte";
import type {
  MarkdownComponents,
  MarkdownElementAttributes,
} from "../types.js";
import { TABLE_SECTIONS, TAG_NAME, WHITESPACE } from "./constants.js";
import { toElementAttributes, toTagProps } from "./toAttributes.js";

/** How one node of a guarded tree is drawn. */
export type DrawnNode =
  | { readonly kind: "text"; readonly value: string }
  | {
      /** A tag, drawn by its component with its attributes as props. */
      readonly kind: "tag";
      readonly component: Component<Record<string, unknown>>;
      readonly props: Readonly<Record<string, string | boolean>>;
      readonly children: readonly ElementContent[];
    }
  | {
      /** An HTML element, drawn by the component that overrides it. */
      readonly kind: "override";
      readonly component: Component<Record<string, unknown>>;
      readonly attributes: MarkdownElementAttributes;
      readonly children: readonly ElementContent[];
    }
  | {
      /** An HTML element, drawn as itself or as the tag its entry names. */
      readonly kind: "element";
      readonly tagName: string;
      readonly attributes: MarkdownElementAttributes;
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
 * Decide how each node of a guarded tree is drawn: text as text, a tag by its
 * component, with its attributes as props, and an HTML element by the
 * component that overrides it, as the tag its entry names, or as itself, with
 * the attributes Markdown produces picked by name. Any other kind of node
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
    const children = toDrawnChildren(node.tagName, node.children);
    if (typeof entry === "function") {
      const component = entry as Component<Record<string, unknown>>;
      return [
        TAG_NAME.test(node.tagName)
          ? { kind: "tag", component, props: toTagProps(node), children }
          : {
              kind: "override",
              component,
              attributes: toElementAttributes(node),
              children,
            },
      ];
    }
    return [
      {
        kind: "element",
        tagName: typeof entry === "string" ? entry : node.tagName,
        attributes: toElementAttributes(node),
        children,
      },
    ];
  });
}
