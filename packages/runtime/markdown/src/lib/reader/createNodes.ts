import type { MarkdownProperties, MarkdownText } from "../tree/types.js";
import type { BuildElement, BuildNode } from "./types.js";

/** Create a text node. */
export function createText(value: string): MarkdownText {
  return { type: "text", value };
}

/** Create an element. */
export function createElement(
  tagName: string,
  properties: MarkdownProperties = {},
  children: BuildNode[] = [],
): BuildElement {
  return { type: "element", tagName, properties, children };
}
