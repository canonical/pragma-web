import type { TextFilterOperator } from "@canonical/dataviews-core";
import type {
  Filters,
  FiltersControl,
  FiltersState,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootScope } from "../context/rootContext.js";
import flag from "../directives/flag.js";

export type FiltersView = {
  readonly scope: RootScope;
  readonly filters: Filters;
  readonly hydrated: boolean;
};

type ControlOf<TKind> = Extract<FiltersControl, { readonly kind: TKind }>;
type Option = ControlOf<"presence">["choices"][number];
type Action = NonNullable<ControlOf<"choices">["switch"]>;
type Typed = ControlOf<"number" | "date" | "text">;

/** A link before scripts run, a button after; neither without an address. */
const renderAction = (
  { filters, hydrated }: FiltersView,
  { id, label, href }: Action,
): unknown => {
  if (hydrated) {
    return html`<button type="button" data-control=${id} @click=${() => filters.choose(id)}>${label}</button>`;
  }
  return href === null
    ? nothing
    : html`<a data-control=${id} href=${href}>${label}</a>`;
};

const renderOption = (
  { filters }: FiltersView,
  type: "checkbox" | "radio",
  name: string | undefined,
  { id, label, value, checked, disabled, count }: Option,
): unknown => html`<label><input
    type=${type}
    name=${ifDefined(name)}
    value=${value}
    .checked=${flag(checked)}
    ?disabled=${disabled}
    aria-describedby=${count === null ? nothing : `${id}-count`}
    data-control=${id}
    @change=${() => filters.choose(id)}
  />${label}</label>${count === null ? nothing : html`<span id=${`${id}-count`}>${count}</span>`}`;

const renderTyped = (view: FiltersView, control: Typed): unknown => {
  const { filters, hydrated } = view;
  const { clear, id, invalid, label, message, readOnly, value } = control;
  const hint = control.kind === "text" ? null : control.hint;
  const match = control.kind === "text" ? control.match : null;
  const type = control.kind === "text" ? "text" : control.type;
  const describedBy = [
    hint === null ? null : `${id}-hint`,
    message === null ? null : `${id}-feedback`,
  ]
    .filter((one) => one !== null)
    .join(" ");
  // The value is written only as it changes: a native field that holds a part
  // of a number reads as empty, and must keep what the reader sees.
  return html`<div>
    <label for=${id}>${label}</label>
    ${
      match === null
        ? nothing
        : html`<select
            data-control=${match.id}
            aria-label=${match.label}
            @change=${({ target }: Event) =>
              filters.match(
                match.id,
                (target as HTMLSelectElement).value as TextFilterOperator,
              )}
          >${match.options.map(
            ({ operator, label: text, disabled }) =>
              html`<option value=${operator} ?disabled=${disabled} .selected=${flag(operator === match.current)}>${text}</option>`,
          )}</select>`
    }
    <input
      id=${id}
      data-control=${id}
      type=${type}
      min=${(control.kind === "text" ? null : control.min) ?? nothing}
      max=${(control.kind === "text" ? null : control.max) ?? nothing}
      step=${type === "number" ? "any" : nothing}
      name=${control.name ?? nothing}
      .value=${value}
      ?readonly=${readOnly}
      aria-invalid=${String(invalid)}
      aria-describedby=${describedBy || nothing}
      @input=${({ target }: Event) => {
        const input = target as HTMLInputElement;
        filters.type(id, input.value, !input.validity.badInput);
      }}
    />
    ${clear === null || !hydrated ? nothing : renderAction(view, { ...clear, href: null })}
    ${hint === null ? nothing : html`<p id=${`${id}-hint`}>${hint}</p>`}
    <p id=${`${id}-feedback`} role="status">${message}</p>
  </div>`;
};

const renderKind = (view: FiltersView, control: FiltersControl): unknown => {
  switch (control.kind) {
    case "choices":
      return html`<fieldset>
        <legend>${control.label}</legend>
        ${repeat(
          control.options,
          ({ id }) => id,
          (option) =>
            renderOption(view, "checkbox", control.name ?? undefined, option),
        )}
        ${control.switch === null ? nothing : renderAction(view, control.switch)}
      </fieldset>`;
    case "presence": {
      const own = view.hydrated ? control.id : undefined;
      return html`<fieldset>
        <legend>${control.label}</legend>
        ${control.choices.map((option) =>
          renderOption(view, "radio", control.name ?? own, option),
        )}
      </fieldset>`;
    }
    default:
      return renderTyped(view, control);
  }
};

const renderControls = (
  view: FiltersView,
  controls: readonly FiltersControl[],
): unknown =>
  repeat(
    controls,
    ({ id }) => id,
    (control) => html`<div>${renderKind(view, control)}${
      control.further.length === 0
        ? nothing
        : html`<ul>${repeat(
            control.further,
            ({ id }) => id,
            ({ label, name, values, clear }) => html`<li>
              <span>${label}</span>
              ${name === null ? nothing : values.map((value) => html`<input type="hidden" name=${name} value=${value} />`)}
              ${renderAction(view, clear)}
            </li>`,
          )}</ul>`
    }</div>`,
  );

const renderRefusals = (
  view: FiltersView,
  refusals: FiltersState["refusals"],
): unknown => html`<p id="refusals">${view.scope.messages.linkRefusals}</p>
  <ul aria-labelledby="refusals">${repeat(
    refusals,
    ({ id }) => id,
    ({ text, clear }) =>
      html`<li><span>${text}</span> ${clear === null ? nothing : renderAction(view, clear)}</li>`,
  )}</ul>`;

/** The filters form: a GET form before scripts, each edit applied after. */
export default function renderFilters(view: FiltersView): unknown {
  const { filters, scope } = view;
  const { messages } = scope;
  const { controls, groupId, hidden, more, refusals } = filters.state.get();
  return html`<form
    class="ds data-views-filters"
    method=${hidden === null ? nothing : "get"}
    @submit=${(event: Event) => {
      event.preventDefault();
      filters.submit();
    }}
  >
    <fieldset class="group" tabindex="-1" data-control=${groupId}>
      <legend>${messages.filters}</legend>
      ${renderControls(view, controls)}
      ${
        more === null
          ? nothing
          : html`<details
              class="more"
              ?open=${more.open}
              @toggle=${({ currentTarget }: Event) =>
                filters.setMoreOpen((currentTarget as HTMLDetailsElement).open)}
            >
              <summary @click=${(event: Event) => {
                // Opened by the machine, which places its controls at once.
                event.preventDefault();
                filters.setMoreOpen(!more.open);
              }}>${messages.moreFilters}</summary>
              ${renderControls(view, more.controls)}
            </details>`
      }
    </fieldset>
    ${refusals.length === 0 ? nothing : renderRefusals(view, refusals)}
    ${
      hidden === null
        ? nothing
        : html`${hidden.map(({ name, value }) => html`<input type="hidden" name=${name} value=${value} />`)}<button type="submit" class="submit">${messages.submitFilters}</button>`
    }
  </form>`;
}
