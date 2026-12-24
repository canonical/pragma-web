import { html, nothing, type TemplateResult } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import renderValue from "../../../common/forms/renderValue.js";
import renderButton from "../../../common/templates/renderButton.js";
import renderIcon from "../../../common/templates/renderIcon.js";
import renderSuggestions from "./renderSuggestions.js";
import spellCombobox, { spellListIds } from "./spellCombobox.js";
import type { QueryInputProps } from "./types.js";

const componentCssClassName = "ds query-input";
const entryCssClassName = "ds query-input-entry";

/** The id of the field's own entry among the toolbar's controls. */
const ENTRY_CONTROL = "entry";

/**
 * A press on the field outside the chips, the entry and the clear control,
 * such as on its padding, the search icon or the hidden count, goes to the
 * entry.
 */
const pressField = (event: MouseEvent): void => {
  const target = event.target as Element;
  const entry = (
    event.currentTarget as Element
  ).querySelector<HTMLInputElement>(`.${entryCssClassName.replace(" ", ".")}`);
  if (entry === null || entry.disabled || target === entry) return;
  // Safari and macOS Firefox focus no button on a press, so focus would
  // drop to the page and the wrapped field collapse before the click
  // lands: the pressed control takes focus itself.
  const control = target.closest<HTMLElement>("button, a");
  if (control !== null) {
    event.preventDefault();
    control.focus();
    return;
  }
  if (target.closest(".ds.query-chip") !== null) {
    // A press on a chip's text, gaps or padding, which take no focus,
    // keeps focus where it is, as in a chip's open entry.
    if (target.closest("input") === null) event.preventDefault();
    return;
  }
  event.preventDefault();
  entry.focus();
};

/**
 * The field a host places where people type text beside a set of structured
 * values: a leading search icon, the chips' group, the free-text entry, a
 * clear control and a list of suggestions. It knows nothing about queries:
 * its host gives it the chips, the text and the suggestions, takes its keys,
 * and hears what is typed and chosen.
 *
 * Before scripts run the entry is a plain search input, which submits with
 * the host's GET form when it has a name, and is inert without one. Once
 * they run it is the combobox that controls the suggestions.
 *
 * @implements ds:global_dataviews.subcomponent.query_input
 *
 * @param props - What the field shows and what its controls do.
 * @returns The field, with its suggestions once scripts run.
 */
export default function renderQueryInput({
  label,
  description,
  chips,
  value,
  placeholder,
  name,
  options,
  open = false,
  highlighted,
  loading = false,
  loadingLabel,
  emptyText,
  footer,
  disabled = false,
  clear,
  tabStop = ENTRY_CONTROL,
  hiddenCount = 0,
  hiddenLabel,
  prefix = "input",
  scripted,
  onInput,
  onSelect,
  onHighlight,
}: QueryInputProps): TemplateResult {
  const ids = spellListIds(prefix);
  const isOpen = scripted && open && !disabled;
  const isOverflowing = hiddenCount > 0;
  const combobox = spellCombobox({
    prefix,
    isOpen,
    holdsStop: tabStop === ENTRY_CONTROL,
    highlighted,
    hasFooter: Boolean(footer),
    onHighlight,
  });
  // The status region's text changes once as loading or the empty list
  // begins, so each is announced once.
  const status = !isOpen
    ? undefined
    : loading
      ? loadingLabel
      : options.length === 0
        ? emptyText
        : undefined;
  const renderClear = (): TemplateResult | typeof nothing => {
    if (clear === undefined) return nothing;
    if (clear.href !== undefined && !disabled) {
      // Button's tertiary icon button, as the scripted route draws it.
      return html`<a
        class="ds button tertiary clear"
        href=${clear.href}
        aria-label=${clear.label}
        data-control="clear"
        ><span class="icon">${renderIcon("close")}</span></a
      >`;
    }
    // Inert until scripts run: without an address, only a script clears.
    return renderButton({
      importance: "tertiary",
      className: "clear",
      icon: "close",
      ariaLabel: clear.label,
      control: "clear",
      disabled: disabled || !scripted,
      onClick: clear.onClear,
    });
  };
  return html`<div
    class=${componentCssClassName}
    ?data-disabled=${disabled}
    ?data-overflowing=${isOverflowing}
  >
    <div class="field" @mousedown=${pressField}>
      ${renderIcon("search", { className: "search-icon" })}
      <div
        class="content"
        role=${scripted ? "toolbar" : nothing}
        aria-label=${scripted ? label : nothing}
        aria-describedby=${
          scripted && description !== undefined ? ids.description : nothing
        }
      >
        ${chips ?? nothing}<input
          type=${scripted ? "text" : "search"}
          class=${entryCssClassName}
          name=${name ?? nothing}
          aria-label=${label}
          placeholder=${
            // The placeholder shows only while no chip is held.
            chips === undefined ? (placeholder ?? nothing) : nothing
          }
          ?disabled=${disabled || (!scripted && name === undefined)}
          data-control=${scripted ? ENTRY_CONTROL : nothing}
          tabindex=${scripted ? (tabStop === ENTRY_CONTROL ? "0" : "-1") : nothing}
          role=${scripted ? "combobox" : nothing}
          autocomplete=${scripted ? "off" : nothing}
          aria-autocomplete=${scripted ? "list" : nothing}
          aria-expanded=${scripted ? String(combobox.expanded) : nothing}
          aria-controls=${(scripted ? combobox.controls : undefined) ?? nothing}
          aria-activedescendant=${
            (scripted ? combobox.activeDescendant : undefined) ?? nothing
          }
          aria-describedby=${
            (scripted ? combobox.describedBy : undefined) ?? nothing
          }
          style=${
            scripted && combobox.anchorName !== undefined
              ? styleMap({ anchorName: combobox.anchorName })
              : nothing
          }
          .value=${renderValue(value)}
          @input=${(event: Event) =>
            onInput((event.target as HTMLInputElement).value)}
          @click=${combobox.onClick}
        />
      </div>
      ${
        hiddenLabel !== undefined && isOverflowing
          ? html`<span class="hidden-count" aria-hidden="true"
              >${hiddenLabel(hiddenCount)}</span
            >`
          : nothing
      }${renderClear()}
    </div>
    ${
      scripted && description !== undefined
        ? html`<span id=${ids.description} hidden>${description}</span>`
        : nothing
    }${
      scripted
        ? renderSuggestions({
            isOpen,
            prefix,
            label,
            options,
            highlighted,
            loading,
            emptyText,
            footer,
            onSelect,
            onHighlight,
          })
        : nothing
    }<span role="status" class="assistive">${status ?? nothing}</span>
  </div>`;
}
