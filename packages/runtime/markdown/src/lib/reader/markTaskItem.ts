import type { MarkdownProperties } from "../tree/types.js";
import { createElement, createText } from "./createNodes.js";
import type { BuildNode } from "./types.js";

/**
 * Put a task item's checkbox at the start of its first paragraph, adding
 * one if the item starts otherwise, and return the item's properties.
 *
 * @note Changes the blocks it is given, which the reader has just built.
 */
export default function markTaskItem(
  blocks: BuildNode[],
  checked: boolean,
): MarkdownProperties {
  const head = blocks.at(0);
  let paragraph = head;
  if (paragraph?.type !== "element" || paragraph.tagName !== "p") {
    paragraph = createElement("p");
    blocks.unshift(paragraph);
  }
  if (paragraph.children.length > 0) {
    paragraph.children.unshift(createText(" "));
  }
  paragraph.children.unshift(
    createElement("input", { type: "checkbox", checked, disabled: true }),
  );
  return { className: ["task-list-item"] };
}
