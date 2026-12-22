import type {
  DataViewsMessages,
  DataViewsState,
  FilterHandle,
} from "@canonical/dataviews-core";
import {
  type FilterInputs,
  QUERY_KEYS,
  readProviderHost,
  spellWireKey,
} from "@canonical/dataviews-core/bindings";
import { html } from "lit";
import type { AnyProvider } from "../context/rootContext.js";
import flag from "../directives/flag.js";
import type { ChoiceFilter } from "../types.js";
import renderHiddenFields from "./renderHiddenFields.js";

export type FiltersView = {
  readonly provider: AnyProvider;
  readonly state: DataViewsState;
  // biome-ignore lint/suspicious/noExplicitAny: the element is not generic at run time
  readonly inputs: FilterInputs<any>;
  readonly filter: ChoiceFilter;
  readonly messages: DataViewsMessages;
};

/** One closed-set filter as a GET form that applies in place under scripts. */
export default function renderFilters(view: FiltersView): unknown {
  const { filter, inputs, messages, provider, state } = view;
  const handle: FilterHandle<ReadonlySet<string>> = inputs.handles[filter.field]
    .isAny as FilterHandle<ReadonlySet<string>>;
  const read = (): ReadonlySet<string> => {
    const applied = handle.applied.get();
    return applied.kind === "value" ? applied.value : new Set();
  };
  const selected = read();
  const name = spellWireKey(filter.field, "isAny");
  const carried = readProviderHost(provider).spellQuery(state);

  const toggle = (option: string): void => {
    // Read now: two changes can come before the next render.
    const standing = read();
    const next = filter.options.filter((candidate) =>
      candidate === option ? !standing.has(option) : standing.has(candidate),
    );
    if (next.length === 0) {
      handle.clear();
    } else {
      handle.set(next);
    }
  };

  return html`<form
    class="ds data-views-filters"
    method="get"
    @submit=${(event: Event) => event.preventDefault()}
  >
    <fieldset>
      <legend>${filter.label}</legend>
      ${filter.options.map(
        (option) => html`<label for=${`${filter.field}-${option}`}><input
          type="checkbox"
          id=${`${filter.field}-${option}`}
          name=${name}
          value=${option}
          .checked=${flag(selected.has(option))}
          @change=${() => toggle(option)}
        />${option}</label>`,
      )}
    </fieldset>
    ${renderHiddenFields(carried, [name, QUERY_KEYS.page, QUERY_KEYS.cursor])}
    <button type="submit" class="submit">${messages.submitFilters}</button>
  </form>`;
}
