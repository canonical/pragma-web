import listFlatChildren from "./listFlatChildren.js";

/**
 * The text of a node as `textContent` gives it, read where it is drawn: a
 * slot's text is what the slot was given, and a host's its shadow root's.
 */
export default function readFlatText(node: Node): string {
  if (node instanceof Text) return node.data;
  if (node instanceof Comment || node instanceof HTMLStyleElement) return "";
  return listFlatChildren(node).map(readFlatText).join("");
}
