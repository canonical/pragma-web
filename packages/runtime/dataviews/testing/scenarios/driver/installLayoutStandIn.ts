import { isInaccessible } from "@testing-library/dom";
import isDrawn from "./isDrawn.js";

/**
 * Give every element the page draws one box, since jsdom lays nothing out: a
 * part that looks for the next control asks which ones have a box.
 *
 * @returns What takes the stand-in away.
 * @note Impure: replaces `Element.prototype.getClientRects` until then.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function installLayoutStandIn(): () => void {
  const original = Element.prototype.getClientRects;
  Element.prototype.getClientRects = function readBoxes(this: Element) {
    const boxes = isDrawn(this) && !isInaccessible(this) ? [new DOMRect()] : [];
    return Object.assign(boxes, { item: (at: number) => boxes.at(at) ?? null });
  };
  return () => {
    Element.prototype.getClientRects = original;
  };
}
