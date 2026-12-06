import type { Token } from "markdown-it";

/**
 * The plain text of an image's description, as Markdown renderers give its
 * `alt`: the text, code and raw HTML it holds, the descriptions of images
 * inside it, and its line endings, with the markup dropped.
 */
export default function toAltText(tokens: readonly Token[]): string {
  let text = "";
  for (const token of tokens) {
    if (token.type === "image") {
      text += toAltText(token.children as Token[]);
    } else if (token.type === "softbreak") {
      text += "\n";
    } else if (
      token.type === "text" ||
      token.type === "code_inline" ||
      token.type === "html_inline"
    ) {
      text += token.content;
    }
  }
  return text;
}
