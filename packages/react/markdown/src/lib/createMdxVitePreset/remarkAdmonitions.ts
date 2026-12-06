import { ADMONITION_MARKER } from "@canonical/markdown-core";
import type { Blockquote, Nodes, Root } from "mdast";

/**
 * Mark a blockquote as an admonition when its first paragraph opens with a
 * `[!KIND]` marker on a line of its own, and take the marker away: its text,
 * the hard break after it, and the paragraph if nothing else is left. The
 * kind reaches the rendered `<blockquote>` as `data-admonition`, as
 * `readMarkdown` gives it.
 *
 * @note Changes the blockquote it is given, as unified transformers do.
 */
function markAdmonition(quote: Blockquote): void {
  const paragraph = quote.children.at(0);
  const text =
    paragraph?.type === "paragraph" ? paragraph.children.at(0) : undefined;
  const match =
    text?.type === "text" ? ADMONITION_MARKER.exec(text.value) : null;
  if (
    paragraph?.type !== "paragraph" ||
    text?.type !== "text" ||
    match === null
  ) {
    return;
  }
  const [marker, kind] = match as unknown as [string, string];
  text.value = text.value.slice(marker.length);
  if (text.value === "") {
    paragraph.children.shift();
    if (paragraph.children.at(0)?.type === "break") {
      paragraph.children.shift();
    }
  }
  if (paragraph.children.length === 0) {
    quote.children.shift();
  }
  quote.data = { hProperties: { dataAdmonition: kind.toLowerCase() } };
}

/**
 * A unified plugin that marks GitHub-style admonitions (`> [!NOTE]`) in a
 * compiled MDX page, as `readMarkdown` marks them in a text. Walks the tree
 * without recursion.
 *
 * @note The transformer it returns changes the tree it is given, as unified
 * transformers do.
 */
export default function remarkAdmonitions(): (tree: Root) => void {
  return (tree) => {
    const pending: Nodes[] = [tree];
    for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
      if (node.type === "blockquote") {
        markAdmonition(node);
      }
      if ("children" in node) {
        pending.push(...(node.children as Nodes[]));
      }
    }
  };
}
