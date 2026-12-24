import { html, type TemplateResult } from "lit";

const componentCssClassName = "ds assistive-text";

/**
 * Text for assistive technology only: one pixel, clipped away.
 *
 * @param text - What is said and not shown.
 * @returns The text.
 */
export default function renderAssistiveText(text: unknown): TemplateResult {
  return html`<span class=${componentCssClassName}>${text}</span>`;
}
