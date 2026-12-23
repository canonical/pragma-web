import {
  isPlainClick,
  type QuickFilter,
  type QuickFilters,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootScope } from "../context/rootContext.js";
import flag from "../directives/flag.js";

type QuickFilterView = {
  readonly scope: RootScope;
  readonly quick: QuickFilters;
  readonly hydrated: boolean;
};

type ButtonFilter = Extract<QuickFilter, { readonly arrangement: "button" }>;
type FilterOf<TKind> = Extract<ButtonFilter, { readonly kind: TKind }>;

const press =
  ({ quick }: QuickFilterView, id: string) =>
  (event: KeyboardEvent): void => {
    const { target } = event;
    const input =
      target instanceof HTMLInputElement && target.type !== "checkbox"
        ? target
        : null;
    if (quick.press(id, readKeyPress(event, input))) {
      event.preventDefault();
    }
  };

/** The filter's name, with what applies said and not shown. */
const renderName = ({ label, appliedLabel }: QuickFilter): unknown =>
  appliedLabel === null
    ? label
    : html`<span aria-hidden="true">${label}</span><span class="assistive">${`${label}, ${appliedLabel}`}</span>`;

const renderWords = (
  { hydrated, quick }: QuickFilterView,
  filter: Extract<QuickFilter, { readonly arrangement: "words" }>,
): unknown => {
  const labelId = `${filter.field}-label`;
  return html`<div role="group" aria-labelledby=${labelId}>
    <span id=${labelId}>${renderName(filter)}</span>
    <ul role="list">${filter.words.map((word) => {
      const { id, current, href, excludedLabel } = word;
      const text =
        excludedLabel === null
          ? word.label
          : html`<span aria-hidden="true">${word.label}</span><span class="assistive">${excludedLabel}</span>`;
      const isCurrent = current ? "true" : nothing;
      return html`<li>${
        hydrated
          ? html`<button
              type="button"
              aria-pressed=${filter.multiple ? String(current) : nothing}
              aria-current=${filter.multiple ? nothing : isCurrent}
              @click=${() => quick.choose(id)}
            >${text}</button>`
          : href === null
            ? html`<span aria-current=${isCurrent}>${text}</span>`
            : html`<a
                href=${href}
                aria-current=${isCurrent}
                @click=${(event: MouseEvent) => {
                  if (isPlainClick(event)) {
                    event.preventDefault();
                    quick.choose(id);
                  }
                }}
              >${text}</a>`
      }</li>`;
    })}</ul>
  </div>`;
};

const renderChoices = (
  view: QuickFilterView,
  { search, options, emptyText, legend, status, ...rest }: FilterOf<"choices">,
): unknown => {
  const { quick } = view;
  const { switch: other } = rest;
  return html`<fieldset>
    <legend>${legend}</legend>
    ${
      search === null
        ? nothing
        : html`<input
            type="text"
            role="searchbox"
            aria-label=${search.label}
            data-control=${search.id}
            .value=${live(search.text)}
            @input=${({ target }: Event) => quick.type(search.id, (target as HTMLInputElement).value)}
            @keydown=${press(view, search.id)}
          />`
    }
    <span role="status" class="assistive">${status}</span>
    ${emptyText === null ? nothing : html`<p>${emptyText}</p>`}
    ${repeat(
      options,
      ({ id }) => id,
      ({ id, label, checked, disabled, count, name, value }) => html`<label for=${id}><input
          type="checkbox"
          id=${id}
          data-control=${id}
          name=${ifDefined(name ?? undefined)}
          value=${value}
          .checked=${flag(checked)}
          ?disabled=${disabled}
          @change=${() => quick.choose(id)}
          @keydown=${press(view, id)}
        />${label}${count === null ? nothing : html`<span class="assistive">, </span>${count}`}</label>`,
    )}
    ${
      other === null
        ? nothing
        : html`<button type="button" data-control=${other.id} @click=${() => quick.choose(other.id)}>${other.label}</button>`
    }
  </fieldset>`;
};

const renderInputs = (
  view: QuickFilterView,
  { field, hint, inputs, kind }: FilterOf<"number" | "date" | "text">,
): unknown => {
  const { quick } = view;
  return html`${hint === null ? nothing : html`<p id=${`${field}-hint`}>${hint}</p>`}${inputs.map(
    ({ id, fault, label, name, value }) => {
      const describedBy = [
        hint === null ? null : `${field}-hint`,
        fault === null ? null : `${id}-fault`,
      ].filter((one) => one !== null);
      return html`<label for=${id}>${label}</label><input
          id=${id}
          type=${kind === "date" ? "date" : "text"}
          inputmode=${kind === "number" ? "decimal" : nothing}
          name=${ifDefined(name ?? undefined)}
          data-control=${id}
          aria-invalid=${fault === null ? nothing : "true"}
          aria-describedby=${describedBy.join(" ") || nothing}
          .value=${live(value)}
          @input=${({ target }: Event) => {
            const input = target as HTMLInputElement;
            quick.type(id, input.value, !input.validity.badInput);
          }}
          @keydown=${press(view, id)}
        />${fault === null ? nothing : html`<p id=${`${id}-fault`}>${fault}</p>`}`;
    },
  )}`;
};

const renderPresence = (
  { hydrated, quick }: QuickFilterView,
  { choices, emptyText, field, label }: FilterOf<"presence">,
): unknown =>
  emptyText !== null
    ? html`<p>${emptyText}</p>`
    : html`<fieldset>
        <legend>${label}</legend>
        ${choices.map(
          ({ id, label: text, current, name, value }) => html`<label for=${id}><input
              type="radio"
              id=${id}
              data-control=${id}
              name=${name ?? (hydrated ? field : nothing)}
              value=${value}
              .checked=${flag(current)}
              @change=${() => quick.choose(id)}
            />${text}</label>`,
        )}
      </fieldset>`;

const renderPanel = (view: QuickFilterView, filter: ButtonFilter): unknown => {
  switch (filter.kind) {
    case "choices":
      return renderChoices(view, filter);
    case "presence":
      return renderPresence(view, filter);
    default:
      return renderInputs(view, filter);
  }
};

/** What a panel opens on: a radio group is entered on its checked one. */
const findFirst = (panel: HTMLElement): HTMLElement =>
  panel.querySelector<HTMLElement>('input[type="radio"]:checked') ??
  panel.querySelector<HTMLElement>(
    "input:not(:disabled), button:not(:disabled)",
  ) ??
  panel;

/** One quick filter: its words, or a button and the panel it opens. */
export default function renderQuickFilter(
  view: QuickFilterView,
  filter: QuickFilter,
): unknown {
  if (filter.arrangement === "words") {
    return renderWords(view, filter);
  }
  const { hydrated, scope } = view;
  const panelId = `${filter.field}-panel`;
  const triggerId = `${filter.field}-trigger`;
  const panel = renderPanel(view, filter);
  return html`<button
      type="button"
      id=${triggerId}
      popovertarget=${panelId}
      aria-haspopup=${hydrated ? "dialog" : nothing}
      aria-expanded=${hydrated ? "false" : nothing}
      aria-controls=${hydrated ? panelId : nothing}
    >${renderName(filter)}</button><div
      id=${panelId}
      popover
      tabindex="-1"
      data-control=${filter.panelId}
      role=${hydrated ? "dialog" : nothing}
      aria-labelledby=${hydrated ? triggerId : nothing}
      @toggle=${({ currentTarget, newState }: ToggleEvent) => {
        const popover = currentTarget as HTMLElement;
        const isOpen = newState === "open";
        popover.previousElementSibling?.setAttribute(
          "aria-expanded",
          String(isOpen),
        );
        if (isOpen) {
          findFirst(popover).focus();
        }
      }}
    >${
      filter.hidden === null
        ? panel
        : html`<form method="get" @submit=${(event: Event) => event.preventDefault()}>${panel}${
            hydrated
              ? nothing
              : html`${filter.hidden.map(({ name, value }) => html`<input type="hidden" name=${name} value=${value} />`)}<button type="submit">${scope.messages.submitQuickFilter}</button>`
          }</form>`
    }</div>`;
}
