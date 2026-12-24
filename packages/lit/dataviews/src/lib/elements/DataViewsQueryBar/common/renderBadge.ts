import { html, type TemplateResult } from "lit";

const componentCssClassName = "ds badge";

/**
 * The design system's Badge, as markup: a count beside a name that says it
 * in words, so the badge itself is hidden from assistive technology.
 *
 * @param value - The count shown.
 * @param title - The count in words, shown as the pointer rests on it.
 * @returns The badge.
 */
export default function renderBadge(
  value: number,
  title: string,
): TemplateResult {
  return html`<span class=${componentCssClassName} title=${title} aria-hidden="true"
    >${value}</span
  >`;
}
