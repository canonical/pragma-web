import { isInaccessible } from "@testing-library/dom";
import isDrawn from "./isDrawn.js";
import listFlatChildren from "./listFlatChildren.js";

/** The root's live region: what it holds is announced, and not seen. */
const ANNOUNCER = ".ds.data-views-announcer";

/**
 * The text a page shows, inside its shadow roots too and in the places its
 * slots give it. What is only announced is left out.
 */
export default function readShownText(node: Node): string {
  if (node instanceof Text) {
    const { parentElement } = node;
    const isClosed =
      parentElement instanceof HTMLDetailsElement && !parentElement.open;
    return isClosed ? "" : node.data;
  }
  if (node instanceof Element) {
    if (node.matches(`style, ${ANNOUNCER}`)) return "";
    // Only a page without scripts has anything in it, and shows it.
    if (node.localName === "noscript") return node.textContent;
    if (!isDrawn(node) || isInaccessible(node)) return "";
  }
  const children = listFlatChildren(node).filter(
    (child) => !(child instanceof Comment),
  );
  // A template leaves one line of text in several nodes: they read as one.
  return children
    .map((child, index) => {
      const isRunningOn =
        child instanceof Text && children[index - 1] instanceof Text;
      return `${isRunningOn ? "" : " "}${readShownText(child)}`;
    })
    .join("");
}
