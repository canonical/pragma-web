import { POSE_RULES, POSE_RULES_MARK } from "../constants.js";

/**
 * Gives a page the rules of a scene held at a pose, once: asked again, the page is left as it is.
 *
 * @param page - The document.
 * @note Impure: it adds a style element to the document's head.
 */
export default function installPoseRules(page: Document): void {
  if (page.querySelector(`style[${POSE_RULES_MARK}]`) !== null) return;
  const sheet = page.createElement("style");
  sheet.setAttribute(POSE_RULES_MARK, "");
  sheet.textContent = POSE_RULES;
  page.head.appendChild(sheet);
}
