import { JSDOM } from "jsdom";

const { document, NodeFilter } = new JSDOM("").window;

/**
 * Serialise markup in the one spelling the HTML standard's serialiser gives
 * it, so two drawers can be compared on the document they produce rather than
 * on how they write it:
 *
 * - comments are dropped: Svelte writes hydration markers (`<!--[-->`,
 *   `<!--]-->`, `<!---->`) that are not part of the document;
 * - attributes are sorted by name: their order carries no meaning, and Svelte
 *   and React write them in different orders;
 * - text and attribute values are escaped the standard way: React writes `"`
 *   in text as `&quot;`, Svelte leaves it;
 * - void elements have no closing slash, and boolean attributes are written
 *   `=""`: React writes `<img/>`;
 * - React's own additions are dropped: the corpus's HTML is written as
 *   React's server renderer writes it, which adds a `<link rel="preload">`
 *   for each image and leaves out an empty `src`, where Svelte writes the
 *   `src=""` the guard left.
 *
 * Whitespace is kept exactly, since it is part of the document.
 * @note Pure: parses into a detached template.
 */
export default function normalizeMarkup(markup: string): string {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const walker = document.createTreeWalker(
    template.content,
    NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_ELEMENT,
  );
  const comments: Node[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node.nodeType === node.COMMENT_NODE) {
      comments.push(node);
      continue;
    }
    const element = node as Element;
    const attributes = [...element.attributes]
      .map(({ name, value }) => [name, value] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    for (const [name] of attributes) {
      element.removeAttribute(name);
    }
    for (const [name, value] of attributes) {
      element.setAttribute(name, value);
    }
  }
  for (const comment of comments) {
    comment.parentNode?.removeChild(comment);
  }
  for (const link of template.content.querySelectorAll('link[rel="preload"]')) {
    link.remove();
  }
  for (const image of template.content.querySelectorAll('img[src=""]')) {
    image.removeAttribute("src");
  }
  template.content.normalize();
  return template.innerHTML;
}
