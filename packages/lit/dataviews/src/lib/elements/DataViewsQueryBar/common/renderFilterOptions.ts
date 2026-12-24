import { isPlainClick } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderAssistiveText from "./renderAssistiveText.js";
import renderConditionMark from "./renderConditionMark.js";
import type { Condition } from "./types.js";

const componentCssClassName = "ds filter-options";

/** One word of a filter. */
type Word = {
  /** Its own among the filter's words. */
  readonly value: string;
  readonly label: string;
  readonly current?: boolean | undefined;
  /** Its name while its value is left out, in the host's words. */
  readonly excludedLabel?: string | undefined;
  /** How many records it finds, in words. */
  readonly count?: string | undefined;
  /** Where choosing it leads: it is a link then. */
  readonly href?: string | undefined;
  /** The id the focus functions find it by. */
  readonly control?: string | undefined;
  readonly onSelect?: (() => void) | undefined;
};

/**
 * Filter options show one filter's values as words, beside its name, for a
 * filter of few values. Each word is a link where it has an address, so it
 * works before scripts run; the word that applies is marked current. With
 * one word at a time, they behave as a radio group whose first word is
 * usually "All"; with several, as toggles. While something applies, the
 * name carries the host's words for it and the mark of its condition, and
 * an excluded value shows the exclusion mark.
 *
 * @implements ds:global_dataviews.component.filter_options
 *
 * @param props - The filter's name, its words, and what applies.
 * @returns The group.
 */
export default function renderFilterOptions({
  id,
  label,
  options,
  multiple = false,
  condition,
  appliedLabel,
  scripted,
}: {
  /** Its own in its shadow root: its label's id is spelled from it. */
  readonly id: string;
  readonly label: string;
  readonly options: readonly Word[];
  readonly multiple?: boolean | undefined;
  readonly condition?: Condition | undefined;
  readonly appliedLabel?: string | undefined;
  readonly scripted: boolean;
}): TemplateResult {
  const labelId = `${id}-label`;
  const renderWord = ({
    label: word,
    current = false,
    excludedLabel,
    count,
    href,
    control,
    onSelect,
  }: Word): TemplateResult => {
    const excluded = excludedLabel !== undefined;
    const className = excluded ? "word excluded" : "word";
    const text = html`${excluded ? renderConditionMark("exclusion") : nothing}${
      // While excluded, the name says so in the host's words.
      excluded
        ? html`<span aria-hidden="true">${word}</span>${renderAssistiveText(
            excludedLabel,
          )}`
        : word
    }${
      count === undefined
        ? nothing
        : // The comma reads the count apart from the word, unseen.
          html`<span class="count">${renderAssistiveText(", ")}${count}</span>`
    }`;
    if (href !== undefined) {
      return html`<a
        class=${className}
        href=${href}
        aria-current=${current ? "true" : nothing}
        data-control=${control ?? nothing}
        @click=${(event: MouseEvent) => {
          // Once scripts run, a plain click chooses in place; a new tab
          // still follows the address.
          if (onSelect === undefined || !isPlainClick(event)) return;
          event.preventDefault();
          event.stopPropagation();
          onSelect();
        }}
        >${text}</a
      >`;
    }
    if (!scripted) {
      // Nothing to lead to and nothing to run it: text, still marked.
      return html`<span
        class=${className}
        aria-current=${current ? "true" : nothing}
        >${text}</span
      >`;
    }
    return html`<button
      type="button"
      class=${className}
      aria-pressed=${multiple ? String(current) : nothing}
      aria-current=${!multiple && current ? "true" : nothing}
      data-control=${control ?? nothing}
      @click=${onSelect}
    >${text}</button>`;
  };
  return html`<div
    id=${id}
    role="group"
    aria-labelledby=${labelId}
    class=${componentCssClassName}
  >
    <span id=${labelId} class="label"
      >${
        // While something applies, one hidden span carries the whole name,
        // so no browser spaces its comma apart.
        appliedLabel === undefined
          ? label
          : html`<span aria-hidden="true">${label}</span
              >${renderAssistiveText(`${label}, ${appliedLabel}`)}`
      }${
        appliedLabel !== undefined && condition !== undefined
          ? renderConditionMark(condition)
          : nothing
      }</span
    >
    <ul class="options" role="list">
      ${repeat(
        options,
        ({ value }) => value,
        (option) => html`<li>${renderWord(option)}</li>`,
      )}
    </ul>
  </div>`;
}
