import { html, type TemplateResult } from "lit";
import type { Condition } from "./types.js";

const componentCssClassName = "ds condition-mark";

/**
 * The mark of a condition, such as `≠` for exclusion, in the text colour,
 * hidden from assistive technology: the words beside it say what it shows.
 *
 * @param condition - The condition marked.
 * @returns The mark, of the class a filter's sheet places it by.
 */
export default function renderConditionMark(
  condition: Condition,
): TemplateResult {
  return html`<span
    class=${`${componentCssClassName} mark`}
    data-condition=${condition}
    aria-hidden="true"
  ></span>`;
}
