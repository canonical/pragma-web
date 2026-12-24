import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderButton from "../../../common/templates/renderButton.js";

const componentCssClassName = "ds data-views-query-bar-message-line";

/** One message the line shows: an error or a warning, and its action. */
type Entry = {
  /** Stable while the message stands. */
  readonly id: string;
  readonly text: string;
  readonly severity: "error" | "warning";
  /**
   * The one action that resolves it, where there is one: a button once
   * scripts run, or, before they do, a link to the address it leads to.
   */
  readonly action?:
    | { readonly label: string; readonly onAction: () => void }
    | { readonly label: string; readonly href: string }
    | undefined;
};

/** A press takes no focus, so the field keeps its layout. */
const keepFocus = (event: Event): void => {
  event.preventDefault();
};

/**
 * The query bar's errors and warnings, visible while the field has focus:
 * an error's look without an alert's role, since the bar's announcer says
 * each one once, politely. Each message may carry the one action that
 * resolves it.
 *
 * @param entries - The messages, in order.
 * @returns The line, or nothing without a message.
 */
export default function renderMessageLine(
  entries: readonly Entry[],
): TemplateResult | typeof nothing {
  if (entries.length === 0) {
    return nothing;
  }
  // No space between the tags: a message's text starts with its first word.
  return html`<div class=${`${componentCssClassName} messages`}
    >${repeat(
      entries,
      ({ id }) => id,
      ({ id, text, severity, action }) =>
        html`<p class="message" data-severity=${severity}
          ><span class="text">${text}</span>${
            action === undefined
              ? nothing
              : "href" in action
                ? html`<a
                    class="action"
                    href=${action.href}
                    data-control=${`merge:${id}`}
                    >${action.label}</a
                  >`
                : renderButton({
                    importance: "tertiary",
                    className: "action",
                    control: `merge:${id}`,
                    label: action.label,
                    onMouseDown: keepFocus,
                    onClick: action.onAction,
                  })
          }</p
        >`,
    )}</div
  >`;
}
