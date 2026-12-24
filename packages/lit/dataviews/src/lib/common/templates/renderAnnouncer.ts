import type { Announcer } from "@canonical/dataviews-core/bindings";
import { html, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";

const componentCssClassName = "ds data-views-announcer";

/**
 * One root's live region: polite, there and empty before it speaks, drawing
 * nothing on screen. Each announcement is a new element, and the others
 * stand: a live region reads what is added to it, so the same words said in
 * two moments are read twice.
 *
 * @param said - What the root's announcer shows now.
 * @returns The region, for the root's shadow root.
 */
export default function renderAnnouncer(
  said: ReturnType<Announcer<TemplateResult>["state"]["get"]>,
): TemplateResult {
  return html`<div
    class=${componentCssClassName}
    aria-live="polite"
    aria-relevant="additions"
  >${repeat(
    said,
    ({ id }) => id,
    ({ words }) =>
      html`<p>${words.map((message, at) => (at === 0 ? message : [" ", message]))}</p>`,
  )}</div>`;
}
