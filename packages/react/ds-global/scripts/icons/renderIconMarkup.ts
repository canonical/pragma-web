import { ID_PLACEHOLDER } from "./constants.js";
import extractContent from "./extractContent.js";
import scopeIds from "./scopeIds.js";

/**
 * Returns the server markup of an icon's content for a symbol id: what both
 * the React and the Svelte icon components render inside the `<symbol>`.
 */
export default function renderIconMarkup(
  iconName: string,
  svg: string,
  id: string,
): string {
  const { content } = scopeIds(iconName, extractContent(iconName, svg));
  return content
    .replaceAll(ID_PLACEHOLDER, id)
    .replace(/<([\w-]+)([^>]*)\/>/g, "<$1$2></$1>");
}
