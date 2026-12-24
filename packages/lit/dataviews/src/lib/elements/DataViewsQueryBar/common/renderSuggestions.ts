import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { spellListIds } from "./spellCombobox.js";
import type { SuggestionsProps } from "./types.js";

const componentCssClassName = "ds query-input-suggestions";

/** A press anywhere in the list keeps focus on the entry. */
const keepFocus = (event: Event): void => {
  event.preventDefault();
};

/** The design system's Spinner, as markup: decorative here. */
const renderSpinner = (): TemplateResult =>
  html`<svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    class="ds spinner"
    aria-hidden="true"
  ><use href="/icons/spinner.svg#spinner"></use></svg>`;

/**
 * The suggestions of a query's field: a manual popover tethered to the
 * focused entry, on the surface above its host's. It holds the listbox of
 * options only; the spinner and the empty text sit beside it, hidden from
 * assistive technology, which the field's status region tells instead. An
 * option's hint is part of its name, after a comma.
 *
 * @param props - The options, the one highlighted, and what pointing at one
 * and choosing it do.
 * @returns The popover, which its host shows and hides.
 */
export default function renderSuggestions({
  prefix,
  label,
  options,
  highlighted,
  loading = false,
  emptyText,
  footer,
  onSelect,
  onHighlight,
}: SuggestionsProps): TemplateResult {
  const ids = spellListIds(prefix);
  return html`<div
    popover="manual"
    class=${`${componentCssClassName} surface`}
    style=${`position-anchor: ${ids.anchor}`}
    @mousedown=${keepFocus}
  >
    <div
      id=${ids.listbox}
      role="listbox"
      aria-label=${label}
      @mouseleave=${() => onHighlight?.(undefined)}
    >
      ${repeat(
        options,
        ({ id }) => id,
        (option, index) => {
          const isUnavailable =
            option.disabled === true || option.current === true;
          return html`<div
            id=${ids.option(option.id)}
            role="option"
            class="option"
            aria-label=${[option.name ?? option.label, option.hint]
              .filter(Boolean)
              .join(", ")}
            aria-selected=${String(option.id === highlighted)}
            aria-disabled=${String(isUnavailable)}
            ?data-current=${option.current === true}
            aria-current=${option.current === true ? "true" : nothing}
            ?data-group-start=${
              index > 0 && option.group !== options.at(index - 1)?.group
            }
            @mousemove=${() => {
              if (option.id !== highlighted) {
                onHighlight?.(isUnavailable ? undefined : option.id);
              }
            }}
            @click=${() => {
              if (!isUnavailable) onSelect?.(option.id);
            }}
            ><span class="option-label">${option.label}</span>${
              // No space between the tags: an option's text is its label,
              // then its hint.
              option.hint
                ? html`<span class="option-hint">${option.hint}</span>`
                : nothing
            }</div
          >`;
        },
      )}
    </div>
    ${
      loading
        ? html`<span class="loading" aria-hidden="true"
            >${renderSpinner()}</span
          >`
        : nothing
    }${
      !loading && options.length === 0 && emptyText
        ? html`<span class="empty" aria-hidden="true">${emptyText}</span>`
        : nothing
    }${
      footer
        ? html`<span id=${ids.footer} class="footer">${footer}</span>`
        : nothing
    }
  </div>`;
}
