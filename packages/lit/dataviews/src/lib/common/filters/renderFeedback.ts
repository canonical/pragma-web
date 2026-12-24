import { html, nothing, type TemplateResult } from "lit";

/**
 * Why what is typed in a filter does not apply, in a status region that is
 * there even when empty, so a message that appears is announced.
 *
 * @param id - The region's id, which the input is described by.
 * @param message - The reason, or null while there is none.
 * @returns The region.
 */
export default function renderFeedback(
  id: string,
  message: string | null,
): TemplateResult {
  return html`<p id=${id} class="feedback" role="status"
    >${message ?? nothing}</p
  >`;
}
