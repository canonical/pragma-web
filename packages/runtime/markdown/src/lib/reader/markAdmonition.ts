import { ADMONITION_MARKER } from "../admonitions/constants.js";
import type { BuildElement } from "./types.js";

/**
 * Mark a blockquote as an admonition when its first paragraph opens with a
 * `[!KIND]` marker on a line of its own, and take the marker away: its
 * text, the hard break after it, and the paragraph if nothing else is left.
 * The kind becomes the blockquote's `dataAdmonition`.
 *
 * @note Changes the blockquote it is given, which the reader has just
 * built.
 */
export default function markAdmonition(quote: BuildElement): void {
  const paragraph = quote.children.at(0);
  if (paragraph?.type !== "element" || paragraph.tagName !== "p") {
    return;
  }
  const text = paragraph.children.at(0);
  const match =
    text?.type === "text" ? ADMONITION_MARKER.exec(text.value) : null;
  if (text?.type !== "text" || match === null) {
    return;
  }
  const [marker, kind] = match as unknown as [string, string];
  text.value = text.value.slice(marker.length);
  if (text.value === "") {
    paragraph.children.shift();
    const next = paragraph.children.at(0);
    if (next?.type === "element" && next.tagName === "br") {
      paragraph.children.splice(0, 2);
    }
  }
  if (paragraph.children.length === 0) {
    quote.children.shift();
  }
  quote.properties.dataAdmonition = kind.toLowerCase();
}
