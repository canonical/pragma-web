import {
  type QuickFilter,
  type QuickFilters,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import interceptSubmit from "../../../common/forms/interceptSubmit.js";
import renderHiddenFields from "../../../common/forms/renderHiddenFields.js";
import renderValue from "../../../common/forms/renderValue.js";
import renderButton from "../../../common/templates/renderButton.js";
import renderFlag from "../../../common/templates/renderFlag.js";
import renderIcon from "../../../common/templates/renderIcon.js";
import renderAssistiveText from "./renderAssistiveText.js";
import renderFilterButton from "./renderFilterButton.js";
import renderFilterOptions from "./renderFilterOptions.js";

type PanelFilter = Extract<QuickFilter, { readonly arrangement: "button" }>;
type ChoicesFilter = Extract<PanelFilter, { readonly kind: "choices" }>;
type PresenceFilter = Extract<PanelFilter, { readonly kind: "presence" }>;
type TypedFilter = Exclude<PanelFilter, ChoicesFilter | PresenceFilter>;
type Commands = Pick<QuickFilters, "choose" | "type" | "press">;

/** What draws one quick filter. */
type Props = {
  readonly filter: QuickFilter;
  /** What its controls run. */
  readonly filters: Commands;
  /** Whether the address is spelled: a panel is a GET form then. */
  readonly hasHref: boolean;
  /** Whether its panel shows, as the host last heard. */
  readonly isOpen: boolean;
  readonly scripted: boolean;
  /** The words of a panel's submit. */
  readonly submitLabel: string;
  readonly onToggle: (open: boolean) => void;
};

/** A part of an id from a field's name: an id reference holds no whitespace. */
const spell = (prefix: string, ...parts: readonly string[]): string =>
  [prefix, ...parts.map(encodeURIComponent)].join("-");

/** Up and Down move between a panel's search and its checkboxes. */
const pressOn =
  (filters: Commands, id: string, field: boolean) =>
  (event: KeyboardEvent): void => {
    const input = field ? (event.currentTarget as HTMLInputElement) : null;
    if (filters.press(id, readKeyPress(event, input))) {
      event.preventDefault();
    }
  };

/**
 * A choice's panel: a checkbox for each option, with its count as part of
 * its name; once scripts run, a search over many options and the switch to
 * the other set. It says when its options are on their way, and how many
 * came.
 */
const renderChoicesPanel = (
  filter: ChoicesFilter,
  filters: Commands,
  prefix: string,
): TemplateResult => {
  const { search, options, emptyText, switch: other } = filter;
  return html`<fieldset class="ds data-views-quick-filter-choices">
    <legend class="legend">${filter.legend}</legend>
    ${
      search === null
        ? nothing
        : html`<div class="search">
            ${renderIcon("search")}
            <div class="ds input text chrome"
              ><input
                type="text"
                role="searchbox"
                aria-label=${search.label}
                placeholder=${search.label}
                data-control=${search.id}
                .value=${renderValue(search.text)}
                @input=${(event: Event) =>
                  filters.type(
                    search.id,
                    (event.target as HTMLInputElement).value,
                  )}
                @keydown=${pressOn(filters, search.id, false)}
            /></div>
          </div>`
    }<span class="ds assistive-text" role="status">${filter.status}</span>
    <div class="options">
      ${emptyText === null ? nothing : html`<p class="status">${emptyText}</p>`}${repeat(
        options,
        ({ id }) => id,
        ({ id, label, checked, disabled, count, name, value }) => {
          const inputId = spell(prefix, id);
          return html`<label for=${inputId} class="option"
            ><input
              type="checkbox"
              class="ds form-checkbox"
              id=${inputId}
              data-control=${id}
              name=${name ?? nothing}
              value=${value}
              .checked=${renderFlag(checked)}
              ?disabled=${disabled}
              @change=${() => filters.choose(id)}
              @keydown=${pressOn(filters, id, false)}
            />${label}${
              count === null
                ? nothing
                : html`${renderAssistiveText(", ")}<span class="count"
                      >${count}</span
                    >`
            }</label
          >`;
        },
      )}
    </div>
    ${
      other === null
        ? nothing
        : renderButton({
            importance: "tertiary",
            className: "switch",
            control: other.id,
            label: other.label,
            onClick: () => filters.choose(other.id),
          })
    }
  </fieldset>`;
};

/**
 * A presence's panel: a group of three radios, any record, records that
 * hold a value, and records that hold none. Arrow keys move within the
 * group natively, choosing each radio they reach.
 */
const renderPresencePanel = (
  filter: PresenceFilter,
  filters: Commands,
  prefix: string,
  scripted: boolean,
): TemplateResult => {
  if (filter.emptyText !== null) {
    return html`<p class="ds data-views-quick-filter-presence"
      >${filter.emptyText}</p
    >`;
  }
  return html`<fieldset class="ds data-views-quick-filter-presence">
    <legend class="legend">${filter.label}</legend>
    ${repeat(
      filter.choices,
      ({ id }) => id,
      ({ id, label, current, name, value }) => {
        const inputId = spell(prefix, id);
        return html`<label for=${inputId} class="option"
          ><input
            class="ds form-radio"
            type="radio"
            id=${inputId}
            data-control=${id}
            name=${
              // Radios group by their name: without the address's, a name
              // of the panel's own, once scripts run, so the arrow keys
              // move within the group.
              name ?? (scripted ? spell(prefix, "group") : nothing)
            }
            value=${name === null ? nothing : value}
            .checked=${renderFlag(current)}
            tabindex=${
              // Once scripts run, only the checked radio takes Tab, so
              // opening the panel lands on it.
              scripted && !current ? "-1" : nothing
            }
            @change=${() => filters.choose(id)}
          />${label}</label
        >`;
      },
    )}
  </fieldset>`;
};

/**
 * One typed value of a panel: a labelled input showing what applies, a date
 * in a native date input. Enter, or leaving the input, applies what was
 * typed; a value that does not read marks the input invalid and says why.
 */
const renderTypedInput = (
  kind: TypedFilter["kind"],
  { id, label, value, fault, name }: TypedFilter["inputs"][number],
  filters: Commands,
  prefix: string,
  hintId: string | undefined,
): TemplateResult => {
  const labelId = spell(prefix, id, "label");
  const errorId = spell(prefix, id, "error");
  const describedBy = [hintId, fault === null ? undefined : errorId]
    .filter(Boolean)
    .join(" ");
  const input = html`<input
    type=${kind === "date" ? "date" : "text"}
    class=${kind === "date" ? "ds input date chrome" : nothing}
    name=${name ?? nothing}
    inputmode=${kind === "number" ? "decimal" : nothing}
    data-control=${id}
    aria-labelledby=${labelId}
    aria-invalid=${fault === null ? nothing : "true"}
    aria-describedby=${describedBy || nothing}
    .value=${renderValue(value)}
    @input=${({ target }: Event) => {
      const field = target as HTMLInputElement;
      // A date with a part cleared or half typed reads as empty.
      filters.type(id, field.value, !field.validity.badInput);
    }}
    @keydown=${pressOn(filters, id, true)}
  />`;
  return html`<div class="ds data-views-quick-filter-typed">
    <div class="field">
      <span id=${labelId} class="label">${label}</span>${
        kind === "date"
          ? input
          : html`<div class="ds input text chrome">${input}</div>`
      }
    </div>
    ${fault === null ? nothing : html`<p id=${errorId} class="error">${fault}</p>`}
  </div>`;
};

/** A number's, a date's or a text's panel: an input for each value typed. */
const renderTypedPanel = (
  filter: TypedFilter,
  filters: Commands,
  prefix: string,
): TemplateResult => {
  const hintId = filter.hint === null ? undefined : spell(prefix, "hint");
  return html`<div
    class=${
      filter.kind === "text"
        ? "ds data-views-quick-filter-text"
        : "ds data-views-quick-filter-bounds"
    }
  >
    ${
      filter.kind === "text" || filter.hint === null
        ? nothing
        : html`<p id=${hintId ?? nothing} class="hint">${filter.hint}</p>`
    }${repeat(
      filter.inputs,
      ({ id }) => id,
      (input) =>
        renderTypedInput(
          filter.kind,
          input,
          filters,
          prefix,
          filter.kind === "text" ? undefined : hintId,
        ),
    )}
  </div>`;
};

/** The controls a filter's kind edits through. */
const renderPanel = (
  filter: PanelFilter,
  filters: Commands,
  prefix: string,
  scripted: boolean,
): TemplateResult => {
  switch (filter.kind) {
    case "choices":
      return renderChoicesPanel(filter, filters, prefix);
    case "presence":
      return renderPresencePanel(filter, filters, prefix, scripted);
    default:
      return renderTypedPanel(filter, filters, prefix);
  }
};

/**
 * One field's quick filter, beside the bar's field: its values as words, or
 * a filter button that opens a panel of the controls its kind edits through.
 * Before scripts run, over an address, each word is a link and the panel is
 * a GET form with its submit; once they run, each choice applies at once.
 *
 * @param props - The filter, what its controls run, and how it stands.
 * @returns The words, or the button with its panel.
 */
export default function renderQuickFilter({
  filter,
  filters,
  hasHref,
  isOpen,
  scripted,
  submitLabel,
  onToggle,
}: Props): TemplateResult {
  const { label, applied, appliedLabel } = filter;
  const condition = filter.condition ?? undefined;
  const prefix = spell("quick", filter.field);
  if (filter.arrangement === "words") {
    return renderFilterOptions({
      id: prefix,
      label,
      multiple: filter.multiple,
      condition,
      appliedLabel: appliedLabel ?? undefined,
      scripted,
      options: filter.words.map(
        ({ id, label: word, current, excludedLabel, href }) => ({
          value: id,
          label: word,
          current,
          excludedLabel: excludedLabel ?? undefined,
          control: id,
          // Links only before scripts: buttons take their place.
          href: scripted ? undefined : (href ?? undefined),
          onSelect: () => filters.choose(id),
        }),
      ),
    });
  }
  const panel = renderPanel(filter, filters, prefix, scripted);
  return renderFilterButton({
    id: prefix,
    label,
    condition,
    ...(appliedLabel === null ? {} : { applied, appliedLabel }),
    isOpen,
    panelControl: filter.panelId,
    scripted,
    onToggle,
    content: html`<div class="body"
      >${
        hasHref
          ? html`<form
              method="get"
              class="ds data-views-quick-filter-form"
              @submit=${interceptSubmit}
            >
              ${panel}${
                scripted
                  ? nothing
                  : html`${renderHiddenFields(
                      filter.hidden ?? [],
                    )}${renderButton({
                      type: "submit",
                      importance: "secondary",
                      className: "apply",
                      label: submitLabel,
                    })}`
              }
            </form>`
          : panel
      }</div
    >`,
  });
}
