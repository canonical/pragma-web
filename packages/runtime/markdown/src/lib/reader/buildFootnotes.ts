import normalizeUri from "../urls/normalizeUri.js";
import { FOOTNOTE_CLOSE } from "./addFootnoteSyntax.js";
import buildBlocks from "./buildBlocks.js";
import { createElement, createText } from "./createNodes.js";
import foldTags from "./foldTags.js";
import joinNodes from "./joinNodes.js";
import type { BuildContext, BuildElement, BuildNode } from "./types.js";

/** The links from a note back to each of its references. */
function buildBackReferences(
  target: string,
  number: number,
  count: number,
): BuildNode[] {
  const links: BuildNode[] = [];
  for (let reference = 1; reference <= count; reference += 1) {
    const suffix = reference > 1 ? `-${reference}` : "";
    if (links.length > 0) {
      links.push(createText(" "));
    }
    links.push(
      createElement(
        "a",
        {
          href: `#${target}${suffix}`,
          dataFootnoteBackref: "",
          ariaLabel: `Back to reference ${number}${suffix}`,
          className: ["data-footnote-backref"],
        },
        reference > 1
          ? [
              createText("↩"),
              createElement("sup", {}, [createText(String(reference))]),
            ]
          : [createText("↩")],
      ),
    );
  }
  return links;
}

/**
 * Build the footnotes section of a text: each referenced note, in the order
 * of first references, with links back to its references at the end of its
 * last paragraph. A note is built when its turn comes, so the references
 * inside notes are numbered after those of the text, as they are read.
 * Returns `undefined` when nothing is referenced.
 */
export default function buildFootnotes(
  context: BuildContext,
): BuildElement | undefined {
  const { order, counts, definitions } = context.footnotes;
  const items: BuildElement[] = [];
  // `order` grows while notes are built, as notes reference others.
  for (
    let index = 0, label = order.at(0);
    label !== undefined;
    index += 1, label = order.at(index)
  ) {
    // A label is referenced only when the text defines it.
    const definition = definitions.get(label) as { open: number };
    const [blocks] = buildBlocks(definition.open + 1, FOOTNOTE_CLOSE, context);
    const content =
      context.tags === undefined
        ? blocks
        : foldTags(blocks, "the footnote", context);
    const safe = normalizeUri(label.toLowerCase());
    const back = buildBackReferences(
      `${context.idPrefix}user-content-fnref-${safe}`,
      index + 1,
      counts.get(label) as number,
    );
    const tail = content.at(-1);
    if (tail?.type === "element" && tail.tagName === "p") {
      const last = tail.children.at(-1);
      if (last?.type === "text") {
        last.value += " ";
      } else {
        tail.children.push(createText(" "));
      }
      tail.children.push(...back);
    } else {
      content.push(...back);
    }
    items.push(
      createElement(
        "li",
        { id: `${context.idPrefix}user-content-fn-${safe}` },
        joinNodes(content, true),
      ),
    );
  }
  if (items.length === 0) {
    return undefined;
  }
  return createElement(
    "section",
    { dataFootnotes: true, className: ["footnotes"] },
    [
      createElement(
        "h2",
        { className: ["sr-only"], id: `${context.idPrefix}footnote-label` },
        [createText("Footnotes")],
      ),
      createText("\n"),
      createElement("ol", {}, joinNodes(items, true)),
      createText("\n"),
    ],
  );
}
