import type { FilterHandle } from "@canonical/dataviews-core";
import {
  listHiddenFields,
  QUERY_KEYS,
  spellWireKey,
} from "@canonical/dataviews-core/bindings";
import { html } from "lit";
import type { RootScope } from "../context/rootContext.js";
import flag from "../directives/flag.js";
import type { ChoiceFilter } from "../types.js";

/** One closed-set filter as a GET form that applies in place under scripts. */
export default function renderFilters(
  { inputs, messages, names, provider }: RootScope,
  filter: ChoiceFilter,
): unknown {
  const handle: FilterHandle<ReadonlySet<string>> = inputs.handles[filter.field]
    .isAny as FilterHandle<ReadonlySet<string>>;
  const read = (): ReadonlySet<string> => {
    const applied = handle.applied.get();
    return applied.kind === "value" ? applied.value : new Set();
  };
  const selected = read();
  const name = spellWireKey(filter.field, "isAny");
  const { query } = provider.store;
  const carried = listHiddenFields(query.spellHref(query.state.get()), [
    name,
    QUERY_KEYS.page,
    QUERY_KEYS.cursor,
  ]);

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
      <legend>${names.readFieldLabel(filter.field)}</legend>
      ${filter.options.map(
        (option) => html`<label for=${`${filter.field}-${option}`}><input
          type="checkbox"
          id=${`${filter.field}-${option}`}
          name=${name}
          value=${option}
          .checked=${flag(selected.has(option))}
          @change=${() => toggle(option)}
        />${names.readOptionLabel(filter.field, option)}</label>`,
      )}
    </fieldset>
    ${carried.map(({ name, value }) => html`<input type="hidden" name=${name} value=${value} />`)}
    <button type="submit" class="submit">${messages.submitFilters}</button>
  </form>`;
}
