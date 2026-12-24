import { html, type TemplateResult } from "lit";

/**
 * The submit button of a GET form, as the design system's secondary Button:
 * the way to apply a form before scripts run, which its stylesheet hides
 * once they do.
 *
 * @param label - The button's words.
 * @returns The button.
 */
export default function renderSubmit(label: string): TemplateResult {
  return html`<button type="submit" class="ds button secondary submit"
    ><span class="label">${label}</span></button
  >`;
}
