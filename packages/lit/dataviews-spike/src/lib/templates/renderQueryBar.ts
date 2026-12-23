import {
  ENTRY_ID,
  listHiddenFields,
  QUERY_KEYS,
  type QueryBar,
  type QueryBarClause,
  type QueryBarState,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootScope } from "../context/rootContext.js";

export type QueryBarView = {
  readonly scope: RootScope;
  readonly bar: QueryBar;
  readonly hydrated: boolean;
  /** Drawn beside the field. */
  readonly quickFilters: unknown;
};

const spellOptionId = (id: string): string =>
  `option-${encodeURIComponent(id)}`;

/** The nearest control's id, of an event from inside this root. */
const readControlId = ({ target }: Event): string | undefined =>
  (target as Element).closest<HTMLElement>("[data-control]")?.dataset.control;

/** What makes one text field the combobox of the suggestions. */
const readCombobox = ({ suggestions }: QueryBarState, holdsStop: boolean) => {
  const isOpen = suggestions.status !== "closed" && holdsStop;
  const highlighted = "highlighted" in suggestions && suggestions.highlighted;
  return {
    expanded: String(isOpen),
    controls: isOpen ? "suggestions" : nothing,
    active: isOpen && highlighted ? spellOptionId(highlighted) : nothing,
    footer:
      isOpen && "footer" in suggestions && suggestions.footer !== null
        ? "footer"
        : null,
  };
};

const renderClause = (
  view: QueryBarView,
  state: QueryBarState,
  clause: QueryBarClause,
): unknown => {
  const { bar, hydrated } = view;
  const { entry, id, label, parts, refusal, removeHref, removeId } = clause;
  const isEditable = hydrated && refusal === null;
  const readStop = (controlId: string) =>
    hydrated ? (state.tabStop === controlId ? "0" : "-1") : nothing;
  const drawn = parts.map((part) =>
    isEditable
      ? html`<button
          type="button"
          class="segment"
          data-control=${part.id}
          tabindex=${readStop(part.id)}
          aria-label=${part.spoken ?? nothing}
          @click=${() => bar.edit(part.id)}
        >${part.shown}</button>`
      : part.spoken === null
        ? html`<span class="segment">${part.shown}</span>`
        : html`<span class="segment"><span aria-hidden="true">${part.shown}</span><span class="assistive">${part.spoken}</span></span>`,
  );
  if (entry !== null && hydrated) {
    const combobox = readCombobox(state, state.tabStop === entry.id);
    const describedBy = [
      entry.format === null ? null : `${id}-format`,
      entry.fault === null ? null : `${id}-fault`,
      combobox.footer,
    ].filter((one) => one !== null);
    drawn.splice(
      entry.position,
      0,
      html`<span class="entry"><input
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        aria-expanded=${combobox.expanded}
        aria-controls=${combobox.controls}
        aria-activedescendant=${combobox.active}
        data-control=${entry.id}
        tabindex=${readStop(entry.id)}
        aria-label=${entry.label}
        aria-invalid=${entry.fault === null ? nothing : "true"}
        aria-describedby=${describedBy.join(" ") || nothing}
        .value=${live(entry.value)}
        @input=${({ target }: Event) => bar.type(entry.id, (target as HTMLInputElement).value)}
      />${entry.suffix}${
        entry.format === null
          ? nothing
          : html`<span id=${`${id}-format`} hidden>${entry.format}</span>`
      }${
        entry.fault === null
          ? nothing
          : html`<span id=${`${id}-fault`} hidden>${entry.fault}</span>`
      }</span>`,
    );
  }
  const reason = `${id}-reason`;
  const describedBy = refusal === null ? nothing : reason;
  return html`<li><span class="chip" id=${id}><span
      role=${isEditable ? "group" : nothing}
      aria-label=${isEditable ? label : nothing}
    >${drawn}</span>${refusal === null ? nothing : html`<span id=${reason} hidden>${refusal}</span>`}${
      hydrated || removeHref === null
        ? html`<button
            type="button"
            data-control=${removeId}
            tabindex=${readStop(removeId)}
            aria-label=${clause.removeLabel}
            aria-describedby=${describedBy}
            ?disabled=${!hydrated}
            @click=${() => bar.remove(id)}
          >×</button>`
        : html`<a
            data-control=${removeId}
            href=${removeHref}
            aria-label=${clause.removeLabel}
            aria-describedby=${describedBy}
          >×</a>`
    }</span></li>`;
};

const renderSuggestions = (
  { bar }: QueryBarView,
  { suggestions }: QueryBarState,
  label: string,
): unknown => {
  const options = "options" in suggestions ? suggestions.options : [];
  const highlighted = "highlighted" in suggestions && suggestions.highlighted;
  return html`<div
    id="suggestions-popover"
    popover="manual"
    @mousedown=${(event: Event) => event.preventDefault()}
  >
    <div id="suggestions" role="listbox" aria-label=${label} @mouseleave=${() => bar.highlight(null)}>${repeat(
      options,
      ({ id }) => id,
      ({ id, label: text, hint, current }) => html`<div
        id=${spellOptionId(id)}
        role="option"
        aria-label=${[text, hint].filter(Boolean).join(", ")}
        aria-selected=${String(id === highlighted)}
        aria-disabled=${String(current)}
        aria-current=${current ? "true" : nothing}
        @mousemove=${() => {
          if (id !== highlighted) {
            bar.highlight(current ? null : id);
          }
        }}
        @click=${() => {
          if (!current) {
            bar.choose(id);
          }
        }}
      >${text} <span class="hint">${hint}</span></div>`,
    )}</div>
    ${suggestions.status === "empty" ? html`<span aria-hidden="true">${suggestions.text}</span>` : nothing}
    ${"footer" in suggestions && suggestions.footer !== null ? html`<span id="footer">${suggestions.footer}</span>` : nothing}
  </div>
  <span role="status" class="assistive">${"text" in suggestions ? suggestions.text : nothing}</span>`;
};

/** The query bar: the clauses as chips, the entry, suggestions and notices. */
export default function renderQueryBar(view: QueryBarView): unknown {
  const { bar, hydrated, scope } = view;
  const { messages, names, provider } = scope;
  const state = bar.state.get();
  const { query } = provider.store;
  const { slice, window } = query.state.get();
  const carried = query.spellHref({
    slice: { ...slice, search: null },
    window: { ...window, page: 1, cursor: null },
  });
  const label = messages.queryBar({ noun: names.noun });
  const combobox = readCombobox(state, state.tabStop === ENTRY_ID);
  const { clauses, clearHref } = state;

  const field = html`<div
      class="toolbar"
      role=${hydrated ? "toolbar" : nothing}
      aria-label=${hydrated ? label : nothing}
      aria-describedby=${hydrated ? "description" : nothing}
    >
      ${
        clauses.length === 0
          ? nothing
          : html`<ul role="list" aria-label=${messages.appliedFilters}>${repeat(
              clauses,
              ({ id }) => id,
              (clause) => renderClause(view, state, clause),
            )}</ul>`
      }
      <input
        type=${hydrated ? "text" : "search"}
        name=${ifDefined(carried === null ? undefined : QUERY_KEYS.search)}
        role=${hydrated ? "combobox" : nothing}
        autocomplete=${hydrated ? "off" : nothing}
        aria-autocomplete=${hydrated ? "list" : nothing}
        aria-expanded=${hydrated ? combobox.expanded : nothing}
        aria-controls=${hydrated ? combobox.controls : nothing}
        aria-activedescendant=${hydrated ? combobox.active : nothing}
        aria-describedby=${combobox.footer ?? nothing}
        aria-label=${label}
        placeholder=${clauses.length === 0 ? messages.queryBarPlaceholder : nothing}
        data-control=${ENTRY_ID}
        tabindex=${hydrated ? (state.tabStop === ENTRY_ID ? "0" : "-1") : nothing}
        ?disabled=${!hydrated && carried === null}
        .value=${live(state.text)}
        @input=${({ target }: Event) => bar.type(ENTRY_ID, (target as HTMLInputElement).value)}
      />
    </div>
    ${
      !state.clearable
        ? nothing
        : hydrated || clearHref === null
          ? html`<button
              type="button"
              class="clear"
              aria-label=${messages.clearFiltersAndSearch}
              ?disabled=${!hydrated}
              @click=${() => bar.clear()}
            >×</button>`
          : html`<a class="clear" href=${clearHref} aria-label=${messages.clearFiltersAndSearch}>×</a>`
    }`;

  return html`<div
    class="ds data-views-query-bar"
    data-control=${hydrated ? "query-bar" : nothing}
  >
    <div
      class="field"
      @keydown=${(event: KeyboardEvent) => {
        const id = readControlId(event);
        const { target } = event;
        const input = target instanceof HTMLInputElement ? target : null;
        if (id !== undefined && bar.press(id, readKeyPress(event, input))) {
          event.preventDefault();
        }
      }}
    >${
      carried === null
        ? field
        : html`<search><form method="get" @submit=${(event: Event) => event.preventDefault()}>${field}${listHiddenFields(
            carried,
            [QUERY_KEYS.search],
          ).map(
            ({ name, value }) =>
              html`<input type="hidden" name=${name} value=${value} />`,
          )}</form></search>`
    }</div>
    ${hydrated ? html`<span id="description" hidden>${messages.queryBarDescription}</span>` : nothing}
    ${hydrated ? renderSuggestions(view, state, label) : nothing}
    ${view.quickFilters}
    ${repeat(
      state.notices,
      ({ id }) => id,
      ({ id, severity, text, mergeLabel, mergeHref }) => html`<p data-severity=${severity}>${text}${
        mergeLabel === null
          ? nothing
          : hydrated
            ? html` <button
                type="button"
                @mousedown=${(event: Event) => event.preventDefault()}
                @click=${() => bar.merge(id)}
              >${mergeLabel}</button>`
            : mergeHref === null
              ? nothing
              : html` <a href=${mergeHref}>${mergeLabel}</a>`
      }</p>`,
    )}
  </div>`;
}
