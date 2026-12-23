import findFlatParent from "./findFlatParent.js";

/** Whether an element is a part or drawn in it, through shadow roots. */
export default function isInside(element: Element, part: Element): boolean {
  let at: Element | null = element;
  while (at !== null && at !== part) at = findFlatParent(at);
  return at === part;
}
