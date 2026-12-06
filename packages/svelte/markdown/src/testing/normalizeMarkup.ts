import { JSDOM } from "jsdom";

const { document, NodeFilter } = new JSDOM("").window;

/**
 * Parse markup into a detached fragment without the comments Svelte writes
 * as hydration markers (`<!--[-->`, `<!--]-->`, `<!---->`), which are not
 * part of the document.
 * @note Pure: parses into a detached template.
 */
export function parseMarkup(markup: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const walker = document.createTreeWalker(
    template.content,
    NodeFilter.SHOW_COMMENT,
  );
  const comments: Node[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    comments.push(node);
  }
  for (const comment of comments) {
    comment.parentNode?.removeChild(comment);
  }
  template.content.normalize();
  return template.content;
}

/**
 * Tell whether two pieces of markup draw the same document once parsed, the
 * way the core's corpus compares: attribute order and escaping do not count,
 * and neither do Svelte's hydration comments.
 */
export function isSameMarkup(drawn: string, expected: string): boolean {
  return parseMarkup(drawn).isEqualNode(parseMarkup(expected));
}

/**
 * Serialise markup without Svelte's hydration comments, as the HTML
 * standard's serialiser writes it, for comparing two Svelte drawings or
 * reading one in a test.
 */
export default function normalizeMarkup(markup: string): string {
  const container = document.createElement("template");
  container.content.append(parseMarkup(markup));
  return container.innerHTML;
}
