import type { Announcer } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";

const componentCssClassName = "ds data-views-announcer";

/**
 * One root's live region: polite, there and empty before it speaks, drawing
 * nothing on screen. Each announcement is a new element, and the others
 * stand: a live region reads what is added to it, so the same words said in
 * two moments are read twice.
 *
 * Atomic, it is a status region that holds only the latest announcement,
 * read whole each time it changes, for a modal dialog, where the page's
 * region behind it is inert.
 *
 * @param said - What the announcer shows now.
 * @param options - `atomic` draws a dialog's own region.
 * @returns The region, for the shadow root of what speaks.
 */
export default function renderAnnouncer(
  said: ReturnType<Announcer<TemplateResult>["state"]["get"]>,
  { atomic = false }: { readonly atomic?: boolean | undefined } = {},
): TemplateResult {
  return html`<div
    class=${componentCssClassName}
    role=${atomic ? "status" : nothing}
    aria-atomic=${atomic ? "true" : nothing}
    aria-live=${atomic ? nothing : "polite"}
    aria-relevant=${atomic ? nothing : "additions"}
  >${repeat(
    said,
    ({ id }) => id,
    ({ words }) =>
      html`<p>${words.map((message, at) => (at === 0 ? message : [" ", message]))}</p>`,
  )}</div>`;
}
