import findFlatParent from "./findFlatParent.js";

/** `contains`, through shadow roots and slots. */
export default function isInside(node: Element | null, part: Element): boolean {
  let at = node;
  while (at !== null && at !== part) {
    at = findFlatParent(at);
  }
  return at === part;
}
