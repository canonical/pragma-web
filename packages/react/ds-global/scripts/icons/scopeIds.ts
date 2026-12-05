import { ID_PLACEHOLDER } from "./constants.js";
import type { ScopedContent } from "./types.js";

/**
 * Rewrites the ids inside an icon's content. The `<g>` id that names the icon
 * is dropped: the symbol carries the identity. Every other id (a mask or a
 * clip path) is prefixed with the id placeholder, which the symbol id
 * replaces, so two stamps of the same icon never share an id.
 */
export default function scopeIds(
  iconName: string,
  content: string,
): ScopedContent {
  const internal = [...content.matchAll(/\bid="([^"]+)"/g)]
    .map((match) => match.at(1))
    .filter((id): id is string => id !== undefined && id !== iconName);
  let scoped = content.replace(` id="${iconName}"`, "");
  for (const id of internal) {
    scoped = scoped
      .replaceAll(`id="${id}"`, `id="${ID_PLACEHOLDER}-${id}"`)
      .replaceAll(`url(#${id})`, `url(#${ID_PLACEHOLDER}-${id})`)
      .replaceAll(`href="#${id}"`, `href="#${ID_PLACEHOLDER}-${id}"`);
  }
  return { content: scoped, hasInternalIds: internal.length > 0 };
}
