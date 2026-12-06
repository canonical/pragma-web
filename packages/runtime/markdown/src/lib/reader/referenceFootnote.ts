import normalizeUri from "../urls/normalizeUri.js";
import { createElement, createText } from "./createNodes.js";
import type { BuildContext, BuildElement } from "./types.js";

/**
 * Count a reference to a footnote and return the superscript link it is
 * drawn as: numbered by the order of first references, with an id that
 * counts repeated references, pointing at the note, each id after the
 * reading's id prefix.
 */
export default function referenceFootnote(
  label: string,
  { footnotes, idPrefix }: BuildContext,
): BuildElement {
  const { order, counts, indexes } = footnotes;
  const safe = normalizeUri(label.toLowerCase());
  let index = indexes.get(label);
  if (index === undefined) {
    index = order.length;
    order.push(label);
    indexes.set(label, index);
  }
  const count = (counts.get(label) ?? 0) + 1;
  counts.set(label, count);
  return createElement("sup", {}, [
    createElement(
      "a",
      {
        href: `#${idPrefix}user-content-fn-${safe}`,
        id: `${idPrefix}user-content-fnref-${safe}${count > 1 ? `-${count}` : ""}`,
        dataFootnoteRef: true,
        ariaDescribedBy: [`${idPrefix}footnote-label`],
      },
      [createText(String(index + 1))],
    ),
  ]);
}
