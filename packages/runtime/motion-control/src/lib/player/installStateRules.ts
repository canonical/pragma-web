import collectStyles from "./collectStyles.js";
import mirrorStates from "./mirrorStates.js";

/**
 * Gives a page the rules that make its frames answer to the player's marks the way they answer to a real
 * pointer and real focus.
 *
 * The rules are written once into a style element of their own; asked again, the same element is written
 * afresh, so a page that mounts scenes twice does not gather copies.
 *
 * @param page - The document.
 * @note Impure: it adds a style element to the document's head.
 */
export default function installStateRules(page: Document): void {
  const made = page.querySelector<HTMLStyleElement>("style[data-mo-states]");
  // The twins already there are left out of the reading, or each call would mirror the last one's work.
  if (made) made.textContent = "";
  const sheet = made ?? page.createElement("style");
  sheet.setAttribute("data-mo-states", "");
  const twins = mirrorStates(collectStyles(page));
  sheet.textContent = twins;
  if (!made) page.head.appendChild(sheet);
}
